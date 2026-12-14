import { numerosDaGrade } from "./formats";
import { instanciasDe } from "./patterns";
import type { Cartela, Fechamento, FormatoEntrada, Grade, Instancia, Padrao } from "./types";

/** Números (não nulos) que compõem uma instância nesta cartela. */
export function numerosDaInstancia(grade: Grade, instancia: Instancia): number[] {
  const out: number[] = [];
  for (const [r, c] of instancia.posicoes) {
    const v = grade[r]?.[c];
    if (v !== null && v !== undefined) out.push(v);
  }
  return out;
}

/** Números da instância que ainda não saíram. */
export function faltantes(grade: Grade, instancia: Instancia, sorteados: ReadonlySet<number>): number[] {
  return numerosDaInstancia(grade, instancia).filter((n) => !sorteados.has(n));
}

/** Mapa número → índice em que saiu. */
export function indicePorNumero(sorteios: readonly number[]): Map<number, number> {
  const m = new Map<number, number>();
  sorteios.forEach((n, i) => {
    if (!m.has(n)) m.set(n, i);
  });
  return m;
}

/**
 * Índice do sorteio que completou a instância, ou null se ainda não completou.
 */
export function fechamentoDaInstancia(
  grade: Grade,
  instancia: Instancia,
  indices: ReadonlyMap<number, number>,
): number | null {
  let maior = -1;
  for (const n of numerosDaInstancia(grade, instancia)) {
    const i = indices.get(n);
    if (i === undefined) return null;
    if (i > maior) maior = i;
  }
  return maior;
}

/** Todas as instâncias completadas, de todas as cartelas, com o sorteio que as fechou. */
export function detectarFechamentos(
  cartelas: readonly Cartela[],
  formato: FormatoEntrada,
  padroes: readonly Padrao[],
  sorteios: readonly number[],
): Fechamento[] {
  const insts = instanciasDe(formato, padroes);
  const indices = indicePorNumero(sorteios);
  const out: Fechamento[] = [];
  for (const cartela of cartelas) {
    for (const inst of insts) {
      const f = fechamentoDaInstancia(cartela.grade, inst, indices);
      if (f !== null) out.push({ cartelaId: cartela.id, instanciaId: inst.id, fechadoNoSorteio: f });
    }
  }
  return out;
}

export interface LinhaRanking {
  cartelaId: string;
  /** Números da cartela que já saíram. */
  marcados: number;
  totalNumeros: number;
  /** Quantos faltam para a instância mais próxima do padrão. */
  faltam: number;
  instanciaMaisProxima: { id: string; rotulo: string };
  numerosFaltantes: number[];
}

/** Ranking "quem está perto de ganhar" para os padrões da rodada. */
export function ranking(
  cartelas: readonly Cartela[],
  formato: FormatoEntrada,
  padroes: readonly Padrao[],
  sorteios: readonly number[],
): LinhaRanking[] {
  const insts = instanciasDe(formato, padroes);
  const sorteados = new Set(sorteios);

  const linhas = cartelas.map((cartela) => {
    const todos = numerosDaGrade(cartela.grade);
    let melhor = insts[0];
    let melhorFaltantes = faltantes(cartela.grade, melhor, sorteados);
    for (const inst of insts.slice(1)) {
      const f = faltantes(cartela.grade, inst, sorteados);
      if (f.length < melhorFaltantes.length) {
        melhor = inst;
        melhorFaltantes = f;
      }
    }
    return {
      cartelaId: cartela.id,
      marcados: todos.filter((n) => sorteados.has(n)).length,
      totalNumeros: todos.length,
      faltam: melhorFaltantes.length,
      instanciaMaisProxima: { id: melhor.id, rotulo: melhor.rotulo },
      numerosFaltantes: melhorFaltantes,
    };
  });

  return linhas.sort((a, b) => a.faltam - b.faltam || b.marcados - a.marcados);
}

/**
 * Números que o participante esqueceu de marcar.
 * Só considera números sorteados ANTES do último: o aviso aparece
 * quando o número seguinte é sorteado.
 */
export function numerosEsquecidos(
  grade: Grade,
  sorteios: readonly number[],
  marcados: ReadonlySet<number>,
): number[] {
  const naCartela = new Set(numerosDaGrade(grade));
  return sorteios.slice(0, -1).filter((n) => naCartela.has(n) && !marcados.has(n));
}
