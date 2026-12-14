import { describe, expect, it } from "vitest";
import { alertasDoGestor, avaliarConfirmacao } from "../claims";
import { cartelaA, cartelaB, cartelaC, config, estado, LINHA1_A } from "./fixtures";

const todas = [cartelaA, cartelaB, cartelaC];

describe("avaliarConfirmacao", () => {
  it("bingo único: grupo só com a cartela", () => {
    const r = avaliarConfirmacao(estado({ sorteios: LINHA1_A }), todas, "A");
    expect(r).toMatchObject({ status: "ok", instancia: { id: "linha-1" } });
    if (r.status === "ok") expect(r.grupo.map((g) => g.cartelaId)).toEqual(["A"]);
  });

  it("empate: A e B fecham a linha 2 com o mesmo número", () => {
    const r = avaliarConfirmacao(estado({ sorteios: [2, 17, 32, 47, 62] }), todas, "B");
    expect(r.status).toBe("ok");
    if (r.status === "ok") expect(r.grupo.map((g) => g.cartelaId).sort()).toEqual(["A", "B"]);
  });

  it("não é bingo", () => {
    expect(avaliarConfirmacao(estado({ sorteios: [1, 2] }), todas, "A").status).toBe("nao_completo");
  });

  it("dormido: recusa, mas o gestor pode validar mesmo assim", () => {
    const e = estado({ sorteios: [...LINHA1_A, 70] });
    expect(avaliarConfirmacao(e, todas, "A").status).toBe("dormido");
    expect(avaliarConfirmacao(e, todas, "A", { ignorarDormido: true }).status).toBe("ok");
  });

  it("qualquer momento: quem fechou antes tem prioridade", () => {
    // A fecha a linha 1 no 5º número; B fecha a linha 1 dele (6,21,36,51,66) depois.
    const e = estado({
      config: config({ modoDormido: "qualquer_momento", qtdPremios: 2 }),
      sorteios: [...LINHA1_A, 6, 21, 36, 51, 66],
    });
    const r = avaliarConfirmacao(e, todas, "B");
    expect(r.status).toBe("anterior");
    if (r.status === "anterior") expect(r.anteriores.map((f) => f.cartelaId)).toEqual(["A"]);
    expect(avaliarConfirmacao(e, todas, "A").status).toBe("ok");
  });

  it("cartela inexistente", () => {
    expect(avaliarConfirmacao(estado({ sorteios: LINHA1_A }), todas, "Z").status).toBe("nao_completo");
  });
});

describe("alertas de dormido com janela", () => {
  it("continua visível por alguns números e depois some", () => {
    const base = [...LINHA1_A];
    expect(alertasDoGestor(estado({ sorteios: [...base, 70, 71, 72] }), [cartelaA])).toMatchObject([
      { tipo: "bingo_dormido" },
    ]);
    expect(alertasDoGestor(estado({ sorteios: [...base, 70, 71, 72, 73, 74] }), [cartelaA])).toEqual([]);
  });
});
