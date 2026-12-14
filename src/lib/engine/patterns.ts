import { FORMATOS, LETRAS_BINGO, padraoDisponivel } from "./formats";
import type { Formato, Instancia, Padrao, Posicao } from "./types";

function intervalo(n: number): number[] {
  return Array.from({ length: n }, (_, i) => i);
}

function todas(formato: Formato): Posicao[] {
  const { linhas, colunas } = FORMATOS[formato];
  return intervalo(linhas).flatMap((r) => intervalo(colunas).map((c) => [r, c] as const));
}

function linhaInteira(formato: Formato, r: number): Posicao[] {
  return intervalo(FORMATOS[formato].colunas).map((c) => [r, c] as const);
}

/**
 * Lista as instâncias de um padrão. As posições incluem células livres/vazias;
 * na avaliação elas contam sempre como satisfeitas.
 */
export function instancias(formato: Formato, padrao: Padrao): Instancia[] {
  if (!padraoDisponivel(formato, padrao)) {
    throw new Error(`Padrão "${padrao}" não existe no formato ${formato}.`);
  }
  const { linhas, colunas } = FORMATOS[formato];

  switch (padrao) {
    case "linha":
      return intervalo(linhas).map((r) => ({
        id: `linha-${r + 1}`,
        rotulo: `Linha ${r + 1}`,
        posicoes: linhaInteira(formato, r),
      }));
    case "coluna":
      return intervalo(colunas).map((c) => ({
        id: `coluna-${c + 1}`,
        rotulo: `Coluna ${LETRAS_BINGO[c]}`,
        posicoes: intervalo(linhas).map((r) => [r, c] as const),
      }));
    case "diagonal":
      return [
        {
          id: "diagonal-principal",
          rotulo: "Diagonal principal",
          posicoes: intervalo(5).map((i) => [i, i] as const),
        },
        {
          id: "diagonal-secundaria",
          rotulo: "Diagonal secundária",
          posicoes: intervalo(5).map((i) => [i, 4 - i] as const),
        },
      ];
    case "cantos":
      return [
        {
          id: "cantos",
          rotulo: "Quatro cantos",
          posicoes: [
            [0, 0],
            [0, 4],
            [4, 0],
            [4, 4],
          ],
        },
      ];
    case "duas_linhas": {
      const pares: [number, number][] = [
        [0, 1],
        [0, 2],
        [1, 2],
      ];
      return pares.map(([a, b]) => ({
        id: `linhas-${a + 1}-${b + 1}`,
        rotulo: `Linhas ${a + 1} e ${b + 1}`,
        posicoes: [...linhaInteira(formato, a), ...linhaInteira(formato, b)],
      }));
    }
    case "cartela_cheia":
      return [{ id: "cartela-cheia", rotulo: "Cartela cheia", posicoes: todas(formato) }];
  }
}

export function instanciaPorId(formato: Formato, padrao: Padrao, id: string): Instancia | undefined {
  return instancias(formato, padrao).find((i) => i.id === id);
}
