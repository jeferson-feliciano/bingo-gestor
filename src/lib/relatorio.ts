/** Tipos e exportação do relatório do evento (sem acesso a dados). */

export interface PremioRelatorio {
  posicao: number;
  descricao: string | null;
  ganhador: string | null;
  codigo: string | null;
  serial: string | null;
  padrao: string | null;
  numero: number | null;
  ordemNumero: number | null;
  horario: string | null;
  observacoes: string[];
}

export interface RodadaRelatorio {
  ordem: number;
  tipoJogo: string;
  status: string;
  sorteios: number[];
  inicio: string | null;
  fim: string | null;
  premios: PremioRelatorio[];
}

export interface DadosRelatorio {
  evento: { nome: string; data: string | null; formato: string };
  totalCartelas: number;
  totalParticipantes: number;
  rodadas: RodadaRelatorio[];
  geradoEm: string;
}

/** Planilha CSV (separador ";" e BOM, para abrir certo no Excel em português). */
export function relatorioEmCsv(d: DadosRelatorio): string {
  const cab = [
    "Evento",
    "Rodada",
    "Tipo de jogo",
    "Posição",
    "Prêmio",
    "Ganhador",
    "Cartela",
    "Série",
    "Fechou com",
    "Número que fechou",
    "Ordem do número",
    "Horário",
    "Observações",
  ];
  const esc = (v: unknown) => {
    const t = v == null ? "" : String(v);
    return /[";\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
  };
  const linhas = d.rodadas.flatMap((r) =>
    r.premios.map((p) =>
      [
        d.evento.nome,
        r.ordem,
        r.tipoJogo,
        `${p.posicao}º`,
        p.descricao ?? "",
        p.ganhador ?? "Sem ganhador",
        p.codigo ?? "",
        p.serial ?? "",
        p.padrao ?? "",
        p.numero ?? "",
        p.ordemNumero ?? "",
        p.horario ?? "",
        p.observacoes.join(" | "),
      ]
        .map(esc)
        .join(";"),
    ),
  );
  return "﻿" + [cab.join(";"), ...linhas].join("\r\n");
}
