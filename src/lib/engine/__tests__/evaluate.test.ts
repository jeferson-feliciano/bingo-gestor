import { describe, expect, it } from "vitest";
import { detectarFechamentos, numerosEsquecidos, ranking } from "../evaluate";
import { instancias } from "../patterns";
import { cartelaA, cartelaB, cartelaC, grade90, LINHA1_A, LINHA3_A } from "./fixtures";

describe("instâncias", () => {
  it("conta instâncias por padrão", () => {
    expect(instancias("75", "linha")).toHaveLength(5);
    expect(instancias("75", "coluna")).toHaveLength(5);
    expect(instancias("75", "diagonal")).toHaveLength(2);
    expect(instancias("75", "cantos")).toHaveLength(1);
    expect(instancias("90", "linha")).toHaveLength(3);
    expect(instancias("90", "duas_linhas")).toHaveLength(3);
    expect(instancias("90", "cartela_cheia")).toHaveLength(1);
  });

  it("não existe diagonal nem coluna no 90", () => {
    expect(() => instancias("90", "diagonal")).toThrow();
    expect(() => instancias("90", "coluna")).toThrow();
  });
});

describe("detectarFechamentos", () => {
  it("fecha linha com o último número necessário", () => {
    const sorteios = [70, ...LINHA1_A];
    const f = detectarFechamentos([cartelaA], "75", ["linha"], sorteios);
    expect(f).toEqual([{ cartelaId: "A", instanciaId: "linha-1", fechadoNoSorteio: 5 }]);
  });

  it("centro livre conta como marcado (linha 3 com 4 números)", () => {
    const f = detectarFechamentos([cartelaA], "75", ["linha"], LINHA3_A);
    expect(f.map((x) => x.instanciaId)).toEqual(["linha-3"]);
  });

  it("diagonal usa o centro livre", () => {
    const diag = [1, 17, 49, 65]; // (0,0) (1,1) (3,3) (4,4)
    const f = detectarFechamentos([cartelaA], "75", ["diagonal"], diag);
    expect(f.map((x) => x.instanciaId)).toEqual(["diagonal-principal"]);
  });

  it("quatro cantos", () => {
    const f = detectarFechamentos([cartelaA], "75", ["cantos"], [1, 61, 5, 65]);
    expect(f).toHaveLength(1);
  });

  it("90: linha ignora células vazias; duas linhas exige as duas", () => {
    const cartela = { id: "X", grade: grade90 };
    const linha1 = [1, 20, 40, 60, 80];
    expect(detectarFechamentos([cartela], "90", ["linha"], linha1).map((x) => x.instanciaId)).toEqual([
      "linha-1",
    ]);
    expect(detectarFechamentos([cartela], "90", ["duas_linhas"], linha1)).toEqual([]);
    const mais = [...linha1, 5, 25, 45, 65, 75];
    expect(detectarFechamentos([cartela], "90", ["duas_linhas"], mais).map((x) => x.instanciaId)).toEqual([
      "linhas-1-3",
    ]);
  });

  it("não detecta nada com poucos números", () => {
    expect(detectarFechamentos([cartelaA, cartelaC], "75", ["cartela_cheia"], [1, 2, 3])).toEqual([]);
  });
});

describe("ranking", () => {
  it("ordena por quem falta menos", () => {
    const sorteios = [1, 16, 31, 46]; // falta 61 para linha 1 de A
    const r = ranking([cartelaC, cartelaA, cartelaB], "75", ["linha"], sorteios);
    expect(r[0]).toMatchObject({ cartelaId: "A", faltam: 1, numerosFaltantes: [61] });
    expect(r[0].instanciaMaisProxima.id).toBe("linha-1");
    // B e C não têm nenhum número sorteado: empatam atrás de A.
    expect(r.slice(1).map((x) => x.faltam)).toEqual([4, 4]);
  });

  it("conta marcados de toda a cartela", () => {
    const r = ranking([cartelaA], "75", ["cartela_cheia"], [1, 2, 3, 99]);
    expect(r[0]).toMatchObject({ marcados: 3, totalNumeros: 24, faltam: 21 });
  });
});

describe("numerosEsquecidos", () => {
  it("só avisa no sorteio seguinte", () => {
    const g = cartelaA.grade;
    expect(numerosEsquecidos(g, [1], new Set())).toEqual([]);
    expect(numerosEsquecidos(g, [1, 70], new Set())).toEqual([1]);
    expect(numerosEsquecidos(g, [1, 70], new Set([1]))).toEqual([]);
  });

  it("ignora números que não estão na cartela", () => {
    expect(numerosEsquecidos(cartelaA.grade, [70, 71, 2], new Set())).toEqual([]);
  });
});
