import type { Formato, Grade, Padrao } from "./types";

interface DefinicaoFormato {
  linhas: number;
  colunas: number;
  maximo: number;
  numerosPorCartela: number;
  padroes: readonly Padrao[];
}

export const FORMATOS: Record<Formato, DefinicaoFormato> = {
  "75": {
    linhas: 5,
    colunas: 5,
    maximo: 75,
    numerosPorCartela: 24,
    padroes: ["linha", "coluna", "diagonal", "cantos", "cartela_cheia"],
  },
  "90": {
    linhas: 3,
    colunas: 9,
    maximo: 90,
    numerosPorCartela: 15,
    padroes: ["linha", "duas_linhas", "cartela_cheia"],
  },
};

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

export function padraoDisponivel(formato: Formato, padrao: Padrao): boolean {
  return FORMATOS[formato].padroes.includes(padrao);
}

export function numeroValido(formato: Formato, n: number): boolean {
  return Number.isInteger(n) && n >= 1 && n <= FORMATOS[formato].maximo;
}

/** Faixa [min, max] permitida para uma coluna. */
export function faixaDaColuna(formato: Formato, coluna: number): [number, number] {
  if (formato === "75") return [coluna * 15 + 1, coluna * 15 + 15];
  if (coluna === 0) return [1, 9];
  if (coluna === 8) return [80, 90];
  return [coluna * 10, coluna * 10 + 9];
}

/** Letra B-I-N-G-O de um número (apenas formato 75). */
export function letraDoNumero(n: number): string {
  return LETRAS_BINGO[Math.min(4, Math.floor((n - 1) / 15))];
}

/** Rótulo de exibição do número: "N-42" no 75, "42" no 90. */
export function rotuloNumero(formato: Formato, n: number): string {
  return formato === "75" ? `${letraDoNumero(n)}-${n}` : String(n);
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
export function validarGrade(formato: Formato, grade: Grade): ProblemaGrade[] {
  const def = FORMATOS[formato];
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
      const centro = formato === "75" && r === 2 && c === 2;
      if (centro) {
        if (valor !== null) {
          problemas.push({
            codigo: "centro_nao_livre",
            mensagem: "O centro da cartela de 75 deve ser livre.",
            linha: r,
            coluna: c,
          });
        }
        return;
      }
      if (valor === null) {
        if (formato === "75") {
          problemas.push({
            codigo: "celula_vazia",
            mensagem: "Célula sem número.",
            linha: r,
            coluna: c,
          });
        }
        return;
      }
      if (!Number.isInteger(valor)) {
        problemas.push({ codigo: "nao_inteiro", mensagem: "Valor inválido.", linha: r, coluna: c });
        return;
      }
      const [min, max] = faixaDaColuna(formato, c);
      if (valor < min || valor > max) {
        problemas.push({
          codigo: "fora_da_faixa",
          mensagem: `${valor} não pertence a esta coluna (${min}–${max}).`,
          linha: r,
          coluna: c,
        });
      }
      const anterior = vistos.get(valor);
      if (anterior) {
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

    if (formato === "90") {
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
