import { describe, expect, it } from "vitest";
import { encerradaPeloLote, loteMaisRecente } from "../premiacao";

describe("loteMaisRecente", () => {
  it("sem prêmios entregues, lote vazio", () => {
    expect(loteMaisRecente([{ posicao: 1, winner_card_id: null, awarded_at: null }])).toEqual([]);
  });

  it("pega só o último ganhador", () => {
    const lote = loteMaisRecente([
      { posicao: 1, winner_card_id: "a", awarded_at: "2026-12-14T20:00:00.000Z" },
      { posicao: 2, winner_card_id: "b", awarded_at: "2026-12-14T20:05:00.000Z" },
      { posicao: 3, winner_card_id: null, awarded_at: null },
    ]);
    expect(lote.map((p) => p.posicao)).toEqual([2]);
  });

  it("desempate 'leva o próximo': os prêmios do mesmo lote saem juntos", () => {
    const t = "2026-12-14T20:10:00.000Z";
    const lote = loteMaisRecente([
      { posicao: 3, winner_card_id: "c", awarded_at: t },
      { posicao: 1, winner_card_id: "a", awarded_at: "2026-12-14T20:00:00.000Z" },
      { posicao: 2, winner_card_id: "b", awarded_at: t },
    ]);
    expect(lote.map((p) => p.posicao)).toEqual([2, 3]);
  });
});

describe("encerradaPeloLote", () => {
  it("encerramento automático logo após o prêmio", () => {
    expect(encerradaPeloLote("2026-12-14T20:10:01Z", "2026-12-14T20:10:00Z")).toBe(true);
  });
  it("encerramento manual bem depois não conta", () => {
    expect(encerradaPeloLote("2026-12-14T20:30:00Z", "2026-12-14T20:10:00Z")).toBe(false);
    expect(encerradaPeloLote(null, "2026-12-14T20:10:00Z")).toBe(false);
  });
});
