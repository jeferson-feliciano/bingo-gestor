import "server-only";

import Anthropic from "@anthropic-ai/sdk";
import { comoFormato, faixaDaColuna, LAYOUTS, LETRAS_BINGO, type Formato, type Grade } from "@/lib/engine";

export interface ResultadoLeitura {
  grade: Grade;
  serial: string | null;
  legivel: boolean;
  observacao: string | null;
  bruto: unknown;
}

export function leituraDisponivel() {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

/** Grade vazia no formato (centro livre já como null). */
export function gradeVazia(formato: Formato): Grade {
  const { linhas, colunas } = LAYOUTS[formato.layout];
  return Array.from({ length: linhas }, () => Array.from({ length: colunas }, () => null));
}

function descreverCartela(formato: Formato): string {
  if (formato.layout === "75") {
    const faixas = LETRAS_BINGO.map((l, c) => {
      const [a, b] = faixaDaColuna(formato, c);
      return `${l}: ${a} a ${b}`;
    }).join("; ");
    return [
      "A cartela tem 5 colunas (B, I, N, G, O) e 5 linhas.",
      `Faixas de cada coluna: ${faixas}.`,
      formato.centroLivre
        ? "O quadrado do centro (linha 3, coluna N) é livre: devolva null nele."
        : "O quadrado do centro tem número, como os demais.",
    ].join(" ");
  }
  return [
    "A cartela tem 3 linhas e 9 colunas. Cada linha tem exatamente 5 números e 4 espaços vazios.",
    "Coluna 1: 1 a 9; coluna 2: 10 a 19; … coluna 8: 70 a 79; coluna 9: 80 a 90.",
    "Devolva null nos espaços vazios.",
  ].join(" ");
}

const FERRAMENTA = {
  name: "registrar_cartela",
  description: "Registra os números lidos da cartela de bingo da foto.",
  input_schema: {
    type: "object" as const,
    properties: {
      linhas: {
        type: "array",
        description: "Linhas da cartela, de cima para baixo; cada linha com os valores da esquerda para a direita.",
        items: { type: "array", items: { type: ["integer", "null"] } },
      },
      serial: {
        type: ["string", "null"],
        description: "Número de série ou código impresso na cartela (não confundir com os números do jogo).",
      },
      legivel: { type: "boolean", description: "false se a foto não permite ler a cartela com segurança." },
      observacao: { type: ["string", "null"], description: "Problemas da foto (borrada, cortada, reflexo…)." },
    },
    required: ["linhas", "serial", "legivel"],
  },
};

/** Ajusta a resposta ao tamanho do formato e descarta valores impossíveis. */
function normalizar(formato: Formato, linhas: unknown): Grade {
  const base = gradeVazia(formato);
  if (!Array.isArray(linhas)) return base;
  return base.map((linha, r) =>
    linha.map((_, c) => {
      if (formato.layout === "75" && formato.centroLivre && r === 2 && c === 2) return null;
      const v = (linhas[r] as unknown[] | undefined)?.[c];
      const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
      return Number.isInteger(n) && n >= 1 && n <= formato.maximo ? n : null;
    }),
  );
}

/** Último recurso: pega o primeiro objeto JSON escrito na resposta. */
export function jsonDoTexto(texto: string): Record<string, unknown> {
  const inicio = texto.indexOf("{");
  const fim = texto.lastIndexOf("}");
  if (inicio < 0 || fim <= inicio) return {};
  try {
    const v = JSON.parse(texto.slice(inicio, fim + 1));
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}

/** Lê a cartela da foto com o Claude (visão) e devolve a grade para conferência. */
export async function lerCartelaDaFoto(
  entrada: Formato,
  imagemBase64: string,
  mediaType: "image/jpeg" | "image/png" | "image/webp",
): Promise<ResultadoLeitura> {
  const formato = comoFormato(entrada);
  const cliente = new Anthropic();
  const resposta = await cliente.messages.create({
    model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5",
    max_tokens: 1500,
    system:
      "Você lê cartelas de bingo fotografadas e transcreve os números com exatidão. Nunca invente: se um número estiver ilegível, devolva null naquela posição. Se houver mais de uma cartela na foto, leia a maior e mais centralizada.",
    // Sem tool_choice forçado: alguns modelos recusam "tool"/"any". O pedido manda usar a
    // ferramenta e, se o modelo responder em texto, o JSON é lido do texto.
    tools: [FERRAMENTA],
    tool_choice: { type: "auto" },
    messages: [
      {
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: mediaType, data: imagemBase64 } },
          {
            type: "text",
            text: `${descreverCartela(formato)} Leia a cartela da foto e responda chamando a ferramenta ${FERRAMENTA.name}.`,
          },
        ],
      },
    ],
  });

  const uso = resposta.content.find((b) => b.type === "tool_use");
  const texto = resposta.content.map((b) => (b.type === "text" ? b.text : "")).join("\n");
  const dados = (uso && "input" in uso ? uso.input : jsonDoTexto(texto)) as {
    linhas?: unknown;
    serial?: string | null;
    legivel?: boolean;
    observacao?: string | null;
  };

  return {
    grade: normalizar(formato, dados.linhas),
    serial: typeof dados.serial === "string" && dados.serial.trim() ? dados.serial.trim().slice(0, 60) : null,
    legivel: Array.isArray(dados.linhas) && dados.legivel !== false,
    observacao: dados.observacao ?? null,
    bruto: dados,
  };
}
