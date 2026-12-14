import { describe, expect, it } from "vitest";
import {
  assinaturaGrade,
  faixaDaColuna,
  numeroValido,
  rotuloNumero,
  validarGrade,
} from "../formats";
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
