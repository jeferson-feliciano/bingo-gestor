import type { Formato, FormatoEntrada, Grade, Layout, Padrao } from "./types";

interface DefinicaoLayout {
  linhas: number;
  colunas: number;
  padroes: readonly Padrao[];
}

export const LAYOUTS: Record<Layout, DefinicaoLayout> = {
  "75": { linhas: 5, colunas: 5, padroes: ["linha", "coluna", "diagonal", "cantos", "cartela_cheia"] },
  "90": { linhas: 3, colunas: 9, padroes: ["linha", "duas_linhas", "cartela_cheia"] },
};

/** Limites do "último número" no layout de 5 colunas. */
export const MAXIMO_MIN = 25;
export const MAXIMO_MAX = 99;

export const FORMATO_PADRAO: Record<Layout, Formato> = {
  "75": { layout: "75", maximo: 75, centroLivre: true },
  "90": { layout: "90", maximo: 90, centroLivre: false },
};

/** Normaliza a entrada: "75" vira o formato 1–75 com centro livre. */
export function comoFormato(f: FormatoEntrada): Formato {
  return typeof f === "string" ? FORMATO_PADRAO[f] : f;
}

/** Valida a configuração de um formato; devolve a mensagem de erro ou null. */
export function validarFormato(f: Formato): string | null {
  if (f.layout === "90") return f.maximo === 90 ? null : "No bingo de 3 linhas os números vão de 1 a 90.";
  if (!Number.isInteger(f.maximo) || f.maximo < MAXIMO_MIN || f.maximo > MAXIMO_MAX) {
    return `O último número deve ficar entre ${MAXIMO_MIN} e ${MAXIMO_MAX}.`;
  }
  if (f.maximo % 5 !== 0) {
    return "O último número precisa ser múltiplo de 5, para dividir igualmente entre B, I, N, G e O.";
  }
  return null;
}

/** "Bingo 1 a 60" ou "Bingo 90 (3 linhas)". */
export function nomeFormato(entrada: FormatoEntrada): string {
  const f = comoFormato(entrada);
  return f.layout === "90" ? "Bingo 90 (3 linhas)" : `Bingo 1 a ${f.maximo}`;
}

/** Descrição curta das regras da cartela. */
export function detalheFormato(entrada: FormatoEntrada): string {
  const f = comoFormato(entrada);
  if (f.layout === "90") return "3 linhas com 5 números cada, de 1 a 90";
  const t = f.maximo / 5;
  return `B 1–${t}, I ${t + 1}–${2 * t}, N ${2 * t + 1}–${3 * t}, G ${3 * t + 1}–${4 * t}, O ${4 * t + 1}–${f.maximo}${
    f.centroLivre ? ", centro livre" : ""
  }`;
}

export const ROTULO_PADRAO: Record<Padrao, string> = {
  linha: "Linha",
  coluna: "Coluna",
  diagonal: "Diagonal",
  cantos: "Quatro cantos",
  duas_linhas: "Duas linhas",
  cartela_cheia: "Cartela cheia",
};

/** "Linha", "Linha ou coluna", "Linha, coluna ou diagonal". */
export function rotuloPadroes(padroes: readonly Padrao[]): string {
  const nomes = padroes.map((p, i) => (i === 0 ? ROTULO_PADRAO[p] : ROTULO_PADRAO[p].toLowerCase()));
  if (nomes.length <= 1) return nomes[0] ?? "";
  return `${nomes.slice(0, -1).join(", ")} ou ${nomes.at(-1)}`;
}

export const LETRAS_BINGO = ["B", "I", "N", "G", "O"] as const;

export function padroesDoFormato(f: FormatoEntrada): readonly Padrao[] {
  return LAYOUTS[comoFormato(f).layout].padroes;
}

export function padraoDisponivel(f: FormatoEntrada, padrao: Padrao): boolean {
  return padroesDoFormato(f).includes(padrao);
}

export function numeroValido(entrada: FormatoEntrada, n: number): boolean {
  return Number.isInteger(n) && n >= 1 && n <= comoFormato(entrada).maximo;
}

/** Quantos números cabem em cada coluna B-I-N-G-O (layout 75). */
function tamanhoColuna(f: Formato) {
  return f.maximo / 5;
}

/** Faixa [min, max] permitida para uma coluna. */
export function faixaDaColuna(entrada: FormatoEntrada, coluna: number): [number, number] {
  const f = comoFormato(entrada);
  if (f.layout === "75") {
    const t = tamanhoColuna(f);
    return [coluna * t + 1, (coluna + 1) * t];
  }
  if (coluna === 0) return [1, 9];
  if (coluna === 8) return [80, 90];
  return [coluna * 10, coluna * 10 + 9];
}

/** Índice da coluna B-I-N-G-O (0–4) de um número no layout de 5 colunas. */
export function colunaDoNumero(entrada: FormatoEntrada, n: number): number {
  const f = comoFormato(entrada);
  return Math.min(4, Math.max(0, Math.floor((n - 1) / tamanhoColuna(f))));
}

/** Letra B-I-N-G-O de um número (layout de 5 colunas). */
export function letraDoNumero(entrada: FormatoEntrada, n: number): string {
  return LETRAS_BINGO[colunaDoNumero(entrada, n)];
}

/** Rótulo de exibição: "N-42" no layout de 5 colunas, "42" no de 3 linhas. */
export function rotuloNumero(entrada: FormatoEntrada, n: number): string {
  return comoFormato(entrada).layout === "75" ? `${letraDoNumero(entrada, n)}-${n}` : String(n);
}

/** Números que aparecem em uma cartela. */
export function numerosPorCartela(entrada: FormatoEntrada): number {
  const f = comoFormato(entrada);
  return f.layout === "90" ? 15 : f.centroLivre ? 24 : 25;
}

export type CodigoProblema =
  | "dimensao"
  | "centro_nao_livre"
  | "celula_vazia"
  | "fora_da_faixa"
  | "repetido"
  | "nao_inteiro"
  | "qtd_por_linha";

export interface ProblemaGrade {
  codigo: CodigoProblema;
  mensagem: string;
  linha?: number;
  coluna?: number;
}

/**
 * Valida uma grade contra as regras do formato.
 * Usado após a leitura da foto para destacar células suspeitas.
 */
export function validarGrade(entrada: FormatoEntrada, grade: Grade): ProblemaGrade[] {
  const f = comoFormato(entrada);
  const def = LAYOUTS[f.layout];
  const problemas: ProblemaGrade[] = [];

  if (
    !Array.isArray(grade) ||
    grade.length !== def.linhas ||
    grade.some((l) => !Array.isArray(l) || l.length !== def.colunas)
  ) {
    return [
      {
        codigo: "dimensao",
        mensagem: `A cartela deve ter ${def.linhas} linhas e ${def.colunas} colunas.`,
      },
    ];
  }

  const vistos = new Map<number, [number, number]>();

  grade.forEach((linha, r) => {
    linha.forEach((valor, c) => {
      const centroLivre = f.layout === "75" && f.centroLivre && r === 2 && c === 2;
      if (centroLivre) {
        if (valor !== null) {
          problemas.push({
            codigo: "centro_nao_livre",
            mensagem: "O centro desta cartela é livre.",
            linha: r,
            coluna: c,
          });
        }
        return;
      }
      if (valor === null) {
        if (f.layout === "75") {
          problemas.push({ codigo: "celula_vazia", mensagem: "Célula sem número.", linha: r, coluna: c });
        }
        return;
      }
      if (!Number.isInteger(valor)) {
        problemas.push({ codigo: "nao_inteiro", mensagem: "Valor inválido.", linha: r, coluna: c });
        return;
      }
      const [min, max] = faixaDaColuna(f, c);
      if (valor < min || valor > max) {
        problemas.push({
          codigo: "fora_da_faixa",
          mensagem: `${valor} não pertence a esta coluna (${min}–${max}).`,
          linha: r,
          coluna: c,
        });
      }
      if (vistos.has(valor)) {
        problemas.push({
          codigo: "repetido",
          mensagem: `O número ${valor} aparece mais de uma vez.`,
          linha: r,
          coluna: c,
        });
      } else {
        vistos.set(valor, [r, c]);
      }
    });

    if (f.layout === "90") {
      const qtd = linha.filter((v) => v !== null).length;
      if (qtd !== 5) {
        problemas.push({
          codigo: "qtd_por_linha",
          mensagem: `A linha ${r + 1} tem ${qtd} números; o esperado são 5.`,
          linha: r,
        });
      }
    }
  });

  return problemas;
}

/** Todos os números de uma grade. */
export function numerosDaGrade(grade: Grade): number[] {
  return grade.flat().filter((v): v is number => v !== null);
}

/** Assinatura canônica da grade, para detectar cartelas duplicadas. */
export function assinaturaGrade(grade: Grade): string {
  return grade.map((l) => l.map((v) => (v === null ? "_" : v)).join(",")).join("|");
}
