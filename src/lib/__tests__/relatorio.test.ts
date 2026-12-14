import { describe, expect, it } from "vitest";
import { relatorioEmCsv, type DadosRelatorio } from "../relatorio";

const dados: DadosRelatorio = {
  evento: { nome: "Bingo; da Festa", data: null, formato: "Bingo 1 a 75" },
  totalCartelas: 2,
  totalParticipantes: 2,
  geradoEm: "",
  rodadas: [
    {
      ordem: 1,
      tipoJogo: "Linha ou coluna",
      status: "Encerrada",
      sorteios: [5, 20],
      inicio: null,
      fim: null,
      premios: [
        {
          posicao: 1,
          descricao: 'Cesta "grande"',
          ganhador: "Maria",
          codigo: "A1B2",
          serial: null,
          padrao: "Linha 2",
          numero: 20,
          ordemNumero: 2,
          horario: "20:15",
          observacoes: ["Desempate pela pedra: Maria (57) × João (23)"],
        },
        { posicao: 2, descricao: null, ganhador: null, codigo: null, serial: null, padrao: null, numero: null, ordemNumero: null, horario: null, observacoes: [] },
      ],
    },
  ],
};

describe("relatorioEmCsv", () => {
  it("gera cabeçalho, BOM e uma linha por prêmio com escape de ; e aspas", () => {
    const csv = relatorioEmCsv(dados);
    expect(csv.startsWith("﻿")).toBe(true);
    const linhas = csv.slice(1).split("\r\n");
    expect(linhas).toHaveLength(3);
    expect(linhas[0].split(";")[0]).toBe("Evento");
    expect(linhas[1]).toContain('"Bingo; da Festa"');
    expect(linhas[1]).toContain('"Cesta ""grande"""');
    expect(linhas[2]).toContain("Sem ganhador");
  });
});
