import { describe, expect, it } from "vitest";
import {
  agruparReclamacoes,
  alertasDoGestor,
  proximaPosicaoPremio,
  rodadaFinalizada,
  verificarCartela,
} from "../claims";
import { aplicarDesempate, ordenarPorPedras } from "../tiebreak";
import { cartelaA, cartelaB, config, estado, LINHA1_A } from "./fixtures";

describe("verificarCartela", () => {
  it("bingo válido no número que fechou", () => {
    const r = verificarCartela(estado({ sorteios: LINHA1_A }), cartelaA);
    expect(r).toMatchObject({ status: "bingo", instancia: { id: "linha-1" }, fechadoNoSorteio: 4 });
  });

  it("ainda não foi bingo, informando quanto falta", () => {
    const r = verificarCartela(estado({ sorteios: [1, 16, 31] }), cartelaA);
    expect(r).toEqual({ status: "nao_completo", faltam: 2 });
  });

  it("dormido: passou um número sem pedir", () => {
    const e = estado({ sorteios: [...LINHA1_A, 70] });
    expect(verificarCartela(e, cartelaA).status).toBe("dormido");
  });

  it("gestor pode validar dormido mesmo assim", () => {
    const e = estado({ sorteios: [...LINHA1_A, 70] });
    expect(verificarCartela(e, cartelaA, { ignorarDormido: true }).status).toBe("bingo");
  });

  it("modo 'qualquer momento' não dorme", () => {
    const e = estado({
      config: config({ modoDormido: "qualquer_momento" }),
      sorteios: [...LINHA1_A, 70, 71],
    });
    expect(verificarCartela(e, cartelaA).status).toBe("bingo");
  });

  it("sem repetir ganhador: cartela premiada não ganha de novo", () => {
    const e = estado({
      config: config({ qtdPremios: 3 }),
      sorteios: [...LINHA1_A, 2, 17, 32, 47, 62],
      premiacoes: [{ cartelaId: "A", instanciaId: "linha-1" }],
    });
    expect(verificarCartela(e, cartelaA).status).toBe("ja_ganhou");
  });

  it("repetindo ganhador: vale outra instância, não a mesma", () => {
    const base = {
      config: config({ qtdPremios: 3, repetirGanhador: true }),
      premiacoes: [{ cartelaId: "A", instanciaId: "linha-1" }],
    };
    // Sem nova linha completa: a linha 1 já premiada não conta.
    expect(verificarCartela(estado({ ...base, sorteios: [...LINHA1_A, 2] }), cartelaA).status).toBe(
      "nao_completo",
    );
    // Linha 2 fecha no último número → bingo com linha-2.
    const r = verificarCartela(estado({ ...base, sorteios: [...LINHA1_A, 2, 17, 32, 47, 62] }), cartelaA);
    expect(r).toMatchObject({ status: "bingo", instancia: { id: "linha-2" } });
  });

  it("instância consumida em desempate não vale mais", () => {
    const e = estado({
      config: config({ qtdPremios: 2 }),
      sorteios: LINHA1_A,
      premiacoes: [{ cartelaId: "B", instanciaId: "linha-2" }],
      consumidas: [{ cartelaId: "A", instanciaId: "linha-1" }],
    });
    expect(verificarCartela(e, cartelaA).status).toBe("nao_completo");
  });

  it("rodada encerrada quando todos os prêmios saíram", () => {
    const e = estado({ sorteios: LINHA1_A, premiacoes: [{ cartelaId: "B", instanciaId: "linha-2" }] });
    expect(rodadaFinalizada(e)).toBe(true);
    expect(proximaPosicaoPremio(e)).toBeNull();
    expect(verificarCartela(e, cartelaA).status).toBe("rodada_encerrada");
  });

  it("cartela cheia com vários prêmios segue até o último", () => {
    const e = estado({ config: config({ padroes: ["cartela_cheia"], qtdPremios: 3 }) });
    expect(proximaPosicaoPremio(e)).toBe(1);
    expect(proximaPosicaoPremio({ ...e, premiacoes: [{ cartelaId: "A", instanciaId: "cartela-cheia" }] })).toBe(2);
  });
});

describe("alertasDoGestor", () => {
  it("alerta bingo detectado e, no número seguinte, bingo dormido", () => {
    const agora = alertasDoGestor(estado({ sorteios: LINHA1_A }), [cartelaA, cartelaB]);
    expect(agora).toMatchObject([{ cartelaId: "A", tipo: "bingo_detectado" }]);

    const depois = alertasDoGestor(estado({ sorteios: [...LINHA1_A, 70] }), [cartelaA, cartelaB]);
    expect(depois).toMatchObject([{ cartelaId: "A", tipo: "bingo_dormido" }]);

    // Com janela de 1 número, dois números depois o alerta some.
    expect(alertasDoGestor(estado({ sorteios: [...LINHA1_A, 70, 71] }), [cartelaA], 1)).toEqual([]);
  });

  it("detecta empate: duas cartelas fechando com o mesmo número", () => {
    // A linha 2 é igual em A e B: 2, 17, 32, 47, 62
    const alertas = alertasDoGestor(estado({ sorteios: [2, 17, 32, 47, 62] }), [cartelaA, cartelaB]);
    const grupos = agruparReclamacoes(alertas);
    expect(grupos).toHaveLength(1);
    expect(grupos[0].map((f) => f.cartelaId).sort()).toEqual(["A", "B"]);
  });
});

describe("agruparReclamacoes", () => {
  it("separa por número que fechou, em ordem", () => {
    const g = agruparReclamacoes([
      { cartelaId: "B", instanciaId: "linha-2", fechadoNoSorteio: 9 },
      { cartelaId: "A", instanciaId: "linha-1", fechadoNoSorteio: 4 },
      { cartelaId: "A", instanciaId: "linha-3", fechadoNoSorteio: 4 },
    ]);
    expect(g.map((x) => x.map((f) => f.cartelaId))).toEqual([["A"], ["B"]]);
  });
});

describe("desempate", () => {
  it("maior pedra vence", () => {
    expect(ordenarPorPedras({ A: 12, B: 70, C: 33 })).toEqual({ ok: true, ordem: ["B", "C", "A"] });
  });

  it("pedras iguais pedem nova tirada", () => {
    const r = ordenarPorPedras({ A: 12, B: 12, C: 70 });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.repetir.sort()).toEqual(["A", "B"]);
  });

  const inst = { A: "linha-2", B: "linha-2", C: "linha-4" };

  it("volta ao jogo: só o vencedor leva, perdedores têm a instância consumida", () => {
    const r = aplicarDesempate(config({ qtdPremios: 3 }), 3, ["B", "A", "C"], inst);
    expect(r.premiacoes).toEqual([{ cartelaId: "B", instanciaId: "linha-2" }]);
    expect(r.consumidas).toEqual([
      { cartelaId: "A", instanciaId: "linha-2" },
      { cartelaId: "C", instanciaId: "linha-4" },
    ]);
  });

  it("leva o próximo: perdedores recebem os prêmios seguintes enquanto houver", () => {
    const r = aplicarDesempate(config({ modoEmpate: "leva_proximo" }), 2, ["B", "A", "C"], inst);
    expect(r.premiacoes.map((p) => p.cartelaId)).toEqual(["B", "A"]);
    expect(r.consumidas.map((p) => p.cartelaId)).toEqual(["C"]);
  });
});
