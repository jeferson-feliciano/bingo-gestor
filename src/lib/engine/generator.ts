import { comoFormato, faixaDaColuna, LAYOUTS } from "./formats";
import type { FormatoEntrada, Grade } from "./types";

/** Gerador pseudoaleatório determinístico (mulberry32), para seeds e testes. */
export function rngComSemente(semente: number): () => number {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sortear<T>(lista: T[], qtd: number, rng: () => number): T[] {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia.slice(0, qtd);
}

function faixa(min: number, max: number): number[] {
  return Array.from({ length: max - min + 1 }, (_, i) => min + i);
}

/** Gera uma cartela válida (para dados de demonstração e testes). */
export function gerarCartela(entrada: FormatoEntrada, rng: () => number = Math.random): Grade {
  const f = comoFormato(entrada);
  if (f.layout === "75") {
    const colunas = [0, 1, 2, 3, 4].map((c) =>
      sortear(faixa(...faixaDaColuna(f, c)), 5, rng).sort((a, b) => a - b),
    );
    return [0, 1, 2, 3, 4].map((r) =>
      [0, 1, 2, 3, 4].map((c) => (f.centroLivre && r === 2 && c === 2 ? null : colunas[c][r])),
    );
  }

  // 90: 15 números, 5 por linha, cada coluna com 1 a 3 números, ordenados na coluna.
  const { linhas, colunas } = LAYOUTS["90"];
  for (;;) {
    const mascara = Array.from({ length: linhas }, () =>
      new Set(sortear(faixa(0, colunas - 1), 5, rng)),
    );
    const porColuna = faixa(0, colunas - 1).map((c) => mascara.filter((m) => m.has(c)).length);
    if (porColuna.some((q) => q === 0)) continue;
    const valores = faixa(0, colunas - 1).map((c) =>
      sortear(faixa(...faixaDaColuna("90", c)), porColuna[c], rng).sort((a, b) => a - b),
    );
    const usados = new Array(colunas).fill(0);
    return faixa(0, linhas - 1).map((r) =>
      faixa(0, colunas - 1).map((c) => (mascara[r].has(c) ? valores[c][usados[c]++] : null)),
    );
  }
}
