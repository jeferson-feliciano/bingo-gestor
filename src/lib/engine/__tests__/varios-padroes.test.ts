import { describe, expect, it } from "vitest";
import { verificarCartela } from "../claims";
import { detectarFechamentos, ranking } from "../evaluate";
import { rotuloPadroes } from "../formats";
import { instanciasDe, normalizarPadroes, padraoPorInstancia } from "../patterns";
import { cartelaA, config, estado } from "./fixtures";

const LCD = ["linha", "coluna", "diagonal"] as const;

describe("vários tipos de jogo na mesma rodada", () => {
  it("junta as instâncias sem repetir", () => {
    expect(instanciasDe("75", [...LCD])).toHaveLength(5 + 5 + 2);
    expect(instanciasDe("75", ["linha", "linha"])).toHaveLength(5);
  });

  it("rótulo legível", () => {
    expect(rotuloPadroes(["linha"])).toBe("Linha");
    expect(rotuloPadroes(["linha", "coluna"])).toBe("Linha ou coluna");
    expect(rotuloPadroes([...LCD])).toBe("Linha, coluna ou diagonal");
  });

  it("normaliza: ordena, tira repetidos, valida formato e cartela cheia sozinha", () => {
    expect(normalizarPadroes("75", ["diagonal", "linha", "linha"])).toEqual({
      ok: true,
      padroes: ["linha", "diagonal"],
    });
    expect(normalizarPadroes("75", []).ok).toBe(false);
    expect(normalizarPadroes("90", ["linha", "diagonal"]).ok).toBe(false);
    expect(normalizarPadroes("75", ["linha", "cartela_cheia"]).ok).toBe(false);
    expect(normalizarPadroes("75", ["cartela_cheia"]).ok).toBe(true);
  });

  it("vale o que fechar primeiro: coluna fecha antes da linha", () => {
    // Coluna B da cartela A: 1,2,3,4,5. Linha 1: 1,16,31,46,61.
    const sorteios = [1, 2, 3, 16, 4, 5];
    const f = detectarFechamentos([cartelaA], "75", [...LCD], sorteios);
    expect(f).toEqual([{ cartelaId: "A", instanciaId: "coluna-1", fechadoNoSorteio: 5 }]);

    const e = estado({ config: config({ padroes: [...LCD] }), sorteios });
    expect(verificarCartela(e, cartelaA)).toMatchObject({ status: "bingo", instancia: { id: "coluna-1" } });
  });

  it("diagonal também vale quando combinada", () => {
    const sorteios = [1, 17, 49, 65]; // diagonal principal com centro livre
    const e = estado({ config: config({ padroes: [...LCD] }), sorteios });
    expect(verificarCartela(e, cartelaA)).toMatchObject({
      status: "bingo",
      instancia: { id: "diagonal-principal" },
    });
  });

  it("só linha: a coluna completa não conta", () => {
    const e = estado({ config: config({ padroes: ["linha"] }), sorteios: [1, 2, 3, 4, 5] });
    expect(verificarCartela(e, cartelaA).status).toBe("nao_completo");
  });

  it("ranking considera o padrão mais próximo entre todos", () => {
    const r = ranking([cartelaA], "75", [...LCD], [1, 2, 3, 4]);
    expect(r[0]).toMatchObject({ faltam: 1, instanciaMaisProxima: { id: "coluna-1" } });
  });

  it("identifica o padrão de uma instância", () => {
    expect(padraoPorInstancia("linhas-1-2")).toBe("duas_linhas");
    expect(padraoPorInstancia("linha-3")).toBe("linha");
    expect(padraoPorInstancia("coluna-2")).toBe("coluna");
    expect(padraoPorInstancia("diagonal-principal")).toBe("diagonal");
    expect(padraoPorInstancia("cantos")).toBe("cantos");
    expect(padraoPorInstancia("cartela-cheia")).toBe("cartela_cheia");
  });
});
