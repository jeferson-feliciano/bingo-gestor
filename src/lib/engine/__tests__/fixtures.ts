import type { Cartela, ConfigRodada, EstadoRodada, Grade } from "../types";

const N = [31, 32, null, 34, 35];

/** Cartela 75 previsível: linha r = [1+r, 16+r, N[r], 46+r, 61+r]. */
export function grade75(deslocamento = 0): Grade {
  return [0, 1, 2, 3, 4].map((r) => [
    1 + r + deslocamento,
    16 + r + deslocamento,
    N[r] === null ? null : (N[r] as number) + deslocamento,
    46 + r + deslocamento,
    61 + r + deslocamento,
  ]);
}

export const grade90: Grade = [
  [1, null, 20, null, 40, null, 60, null, 80],
  [null, 11, null, 30, null, 50, null, 70, 85],
  [5, null, 25, null, 45, null, 65, 75, null],
];

export const cartelaA: Cartela = { id: "A", grade: grade75(0) };
/** Igual à A, mas com a linha 1 trocada: [6, 21, 36, 51, 66]. */
export const cartelaB: Cartela = {
  id: "B",
  grade: [[6, 21, 36, 51, 66], ...grade75(0).slice(1)],
};
export const cartelaC: Cartela = { id: "C", grade: grade75(5) };

export function config(parcial: Partial<ConfigRodada> = {}): ConfigRodada {
  return {
    formato: "75",
    padroes: ["linha"],
    qtdPremios: 1,
    repetirGanhador: false,
    modoDormido: "ate_proximo_numero",
    modoEmpate: "volta_ao_jogo",
    ...parcial,
  };
}

export function estado(parcial: Partial<EstadoRodada> = {}): EstadoRodada {
  return { config: config(), sorteios: [], premiacoes: [], consumidas: [], ...parcial };
}

/** Linha 1 da cartela A (sem centro livre): 1, 16, 31, 46, 61. */
export const LINHA1_A = [1, 16, 31, 46, 61];
/** Linha 3 da cartela A (centro livre): 3, 18, 48, 63. */
export const LINHA3_A = [3, 18, 48, 63];
