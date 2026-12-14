import type { Formato, Layout } from "@/lib/engine";

/** Colunas do evento necessárias para montar o formato da cartela. */
export const CAMPOS_FORMATO = "formato, numero_maximo, centro_livre";

export function formatoDoEvento(e: { formato: string; numero_maximo: number; centro_livre: boolean }): Formato {
  return { layout: e.formato as Layout, maximo: e.numero_maximo, centroLivre: e.centro_livre };
}
