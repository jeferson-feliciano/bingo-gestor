import { describe, expect, it } from "vitest";
import { montarEstadoPublico } from "../estado-publico";

const evento = { nome: "Teste", formato: { layout: "75" as const, maximo: 75, centroLivre: true } };
const rodada = {
  id: "r1", ordem: 1, padroes: ["linha" as const], status: "em_andamento" as const,
  qtd_premios: 3, modo_dormido: "ate_proximo_numero" as const,
};

describe("montarEstadoPublico", () => {
  it("sem rodada, mostra aguardando", () => {
    expect(montarEstadoPublico(evento, null, [], []).rodada).toBeNull();
  });

  it("prêmio da vez é o primeiro sem ganhador", () => {
    const e = montarEstadoPublico(evento, rodada, [5, 20], [
      { posicao: 2, descricao: "Cesta", winner_card_id: null },
      { posicao: 1, descricao: "TV", winner_card_id: "c1" },
      { posicao: 3, descricao: null, winner_card_id: null },
    ]);
    expect(e.rodada?.premioDaVez).toEqual({ posicao: 2, descricao: "Cesta" });
    expect(e.rodada?.rotuloPadrao).toBe("Linha");
    expect(e.sorteios).toEqual([5, 20]);
  });

  it("lista os ganhadores em ordem, com nome", () => {
    const e = montarEstadoPublico(evento, rodada, [5], [
      { posicao: 2, descricao: null, winner_card_id: "c2", awarded_at: "2026-12-14T20:00:00Z", ganhador: { participants: { nome: "João" } } },
      { posicao: 1, descricao: "TV", winner_card_id: "c1", awarded_at: "2026-12-14T19:00:00Z", ganhador: { participants: { nome: "Maria" } } },
      { posicao: 3, descricao: null, winner_card_id: null },
    ]);
    expect(e.ganhadores.map((g) => g.nome)).toEqual(["Maria", "João"]);
  });

  it("todos os prêmios entregues: sem prêmio da vez", () => {
    const e = montarEstadoPublico(evento, rodada, [], [{ posicao: 1, descricao: null, winner_card_id: "c" }]);
    expect(e.rodada?.premioDaVez).toBeNull();
  });
});
