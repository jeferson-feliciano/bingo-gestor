import { describe, expect, it } from "vitest";
import { detectarFechamentos } from "../evaluate";
import {
  assinaturaGrade,
  detalheFormato,
  faixaDaColuna,
  letraDoNumero,
  nomeFormato,
  numerosPorCartela,
  numeroValido,
  rotuloNumero,
  validarFormato,
  validarGrade,
} from "../formats";
import { gerarCartela, rngComSemente } from "../generator";
import { grade75, grade90 } from "./fixtures";

describe("faixas e números", () => {
  it("faixas do 75 seguem B-I-N-G-O", () => {
    expect(faixaDaColuna("75", 0)).toEqual([1, 15]);
    expect(faixaDaColuna("75", 2)).toEqual([31, 45]);
    expect(faixaDaColuna("75", 4)).toEqual([61, 75]);
  });

  it("faixas do 90 tratam as pontas", () => {
    expect(faixaDaColuna("90", 0)).toEqual([1, 9]);
    expect(faixaDaColuna("90", 4)).toEqual([40, 49]);
    expect(faixaDaColuna("90", 8)).toEqual([80, 90]);
  });

  it("valida números do sorteio", () => {
    expect(numeroValido("75", 75)).toBe(true);
    expect(numeroValido("75", 76)).toBe(false);
    expect(numeroValido("75", 0)).toBe(false);
    expect(numeroValido("90", 90)).toBe(true);
    expect(numeroValido("90", 4.5)).toBe(false);
  });

  it("rótulo com letra no 75", () => {
    expect(rotuloNumero("75", 42)).toBe("N-42");
    expect(rotuloNumero("75", 75)).toBe("O-75");
    expect(rotuloNumero("90", 42)).toBe("42");
  });
});

describe("validarGrade 75", () => {
  it("aceita cartela correta", () => {
    expect(validarGrade("75", grade75())).toEqual([]);
  });

  it("rejeita dimensão errada", () => {
    expect(validarGrade("75", grade75().slice(0, 4))[0].codigo).toBe("dimensao");
  });

  it("exige centro livre", () => {
    const g = grade75();
    g[2][2] = 33;
    expect(validarGrade("75", g).map((p) => p.codigo)).toContain("centro_nao_livre");
  });

  it("aponta número fora da coluna e repetido", () => {
    const g = grade75();
    g[0][0] = 20; // B não aceita 20
    g[1][1] = 18; // repete o 18 da linha 3
    const codigos = validarGrade("75", g).map((p) => p.codigo);
    expect(codigos).toContain("fora_da_faixa");
    expect(codigos).toContain("repetido");
  });

  it("aponta célula vazia fora do centro", () => {
    const g = grade75();
    g[4][4] = null;
    expect(validarGrade("75", g)[0]).toMatchObject({ codigo: "celula_vazia", linha: 4, coluna: 4 });
  });
});

describe("validarGrade 90", () => {
  it("aceita cartela correta", () => {
    expect(validarGrade("90", grade90)).toEqual([]);
  });

  it("exige 5 números por linha", () => {
    const g = grade90.map((l) => [...l]);
    g[0][8] = null;
    expect(validarGrade("90", g).map((p) => p.codigo)).toContain("qtd_por_linha");
  });
});

describe("assinatura", () => {
  it("é igual para grades iguais e diferente para diferentes", () => {
    expect(assinaturaGrade(grade75())).toBe(assinaturaGrade(grade75()));
    expect(assinaturaGrade(grade75())).not.toBe(assinaturaGrade(grade75(1)));
  });
});

describe("formato configurável (5 colunas)", () => {
  const F60 = { layout: "75" as const, maximo: 60, centroLivre: true };
  const F60cheio = { layout: "75" as const, maximo: 60, centroLivre: false };

  it("divide as faixas igualmente entre B-I-N-G-O", () => {
    expect(faixaDaColuna(F60, 0)).toEqual([1, 12]);
    expect(faixaDaColuna(F60, 2)).toEqual([25, 36]);
    expect(faixaDaColuna(F60, 4)).toEqual([49, 60]);
    expect(letraDoNumero(F60, 12)).toBe("B");
    expect(letraDoNumero(F60, 13)).toBe("I");
    expect(letraDoNumero(F60, 60)).toBe("O");
    expect(rotuloNumero(F60, 30)).toBe("N-30");
  });

  it("limita o sorteio ao último número", () => {
    expect(numeroValido(F60, 60)).toBe(true);
    expect(numeroValido(F60, 61)).toBe(false);
  });

  it("valida a configuração", () => {
    expect(validarFormato(F60)).toBeNull();
    expect(validarFormato({ ...F60, maximo: 62 })).toMatch(/múltiplo de 5/);
    expect(validarFormato({ ...F60, maximo: 20 })).toMatch(/entre 25 e 99/);
    expect(validarFormato({ layout: "90", maximo: 60, centroLivre: false })).not.toBeNull();
  });

  it("centro com número quando não é livre", () => {
    const g = gerarCartela(F60cheio, rngComSemente(3));
    expect(g[2][2]).not.toBeNull();
    expect(validarGrade(F60cheio, g)).toEqual([]);
    expect(numerosPorCartela(F60cheio)).toBe(25);
    // A mesma grade com centro preenchido não serve para formato de centro livre
    expect(validarGrade(F60, g).map((p) => p.codigo)).toContain("centro_nao_livre");
  });

  it("gera cartelas válidas para vários últimos números", () => {
    const rng = rngComSemente(9);
    for (const maximo of [25, 50, 60, 75, 80, 95]) {
      for (const centroLivre of [true, false]) {
        const f = { layout: "75" as const, maximo, centroLivre };
        expect(validarGrade(f, gerarCartela(f, rng))).toEqual([]);
      }
    }
  });

  it("nomes para exibição", () => {
    expect(nomeFormato(F60)).toBe("Bingo 1 a 60");
    expect(nomeFormato("90")).toBe("Bingo 90 (3 linhas)");
    expect(detalheFormato(F60)).toBe("B 1–12, I 13–24, N 25–36, G 37–48, O 49–60, centro livre");
  });
});

describe("rodada no bingo 1 a 60", () => {
  it("detecta linha com números até 60", () => {
    const F60 = { layout: "75" as const, maximo: 60, centroLivre: false };
    const grade = gerarCartela(F60, rngComSemente(5));
    const linha = grade[2] as number[];
    const f = detectarFechamentos([{ id: "X", grade }], F60, ["linha"], linha);
    expect(f.map((x) => x.instanciaId)).toEqual(["linha-3"]);
  });
});
