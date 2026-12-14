import { colunaDoNumero, comoFormato, type FormatoEntrada } from "@/lib/engine";

export type Letra = "b" | "i" | "n" | "g" | "o";
const LETRAS: Letra[] = ["b", "i", "n", "g", "o"];

export const HEX_LETRA: Record<Letra, string> = {
  b: "#2f6bff",
  i: "#e6366f",
  n: "#11a683",
  g: "#f59e0b",
  o: "#7a4beb",
};

/**
 * Cor de um número. Nas 5 colunas segue a letra (B-I-N-G-O); no 90, as dezenas
 * usam as cinco cores em ciclo (1–9 azul, 10–19 framboesa, …).
 */
export function letraDaCor(formato: FormatoEntrada, n: number): Letra {
  if (comoFormato(formato).layout === "75") return LETRAS[colunaDoNumero(formato, n)];
  const coluna = n >= 80 ? 8 : Math.floor(n / 10);
  return LETRAS[coluna % 5];
}

export function corDoNumero(formato: FormatoEntrada, n: number): string {
  return HEX_LETRA[letraDaCor(formato, n)];
}

/** Classes Tailwind estáticas por letra (precisam existir literalmente para o Tailwind gerar). */
export const CLASSE_FUNDO: Record<Letra, string> = {
  b: "bg-letra-b",
  i: "bg-letra-i",
  n: "bg-letra-n",
  g: "bg-letra-g",
  o: "bg-letra-o",
};

export const CLASSE_TEXTO: Record<Letra, string> = {
  b: "text-letra-b",
  i: "text-letra-i",
  n: "text-letra-n",
  g: "text-letra-g",
  o: "text-letra-o",
};
