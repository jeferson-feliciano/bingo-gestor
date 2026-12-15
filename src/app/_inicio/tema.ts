"use client";

import { useSyncExternalStore } from "react";

export type Tema = "claro" | "escuro";
const CHAVE = "bingo-tema";
const ouvintes = new Set<() => void>();

function lerSalvo(): Tema | null {
  try {
    const v = localStorage.getItem(CHAVE);
    return v === "claro" || v === "escuro" ? v : null;
  } catch {
    return null;
  }
}

function temaAtual(): Tema {
  return lerSalvo() ?? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "escuro" : "claro");
}

function assinar(aviso: () => void) {
  ouvintes.add(aviso);
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  mq.addEventListener("change", aviso);
  return () => {
    ouvintes.delete(aviso);
    mq.removeEventListener("change", aviso);
  };
}

/** Tema da tela inicial: o salvo pela pessoa ou, na primeira vez, o do aparelho. */
export function useTema(): [Tema, (t: Tema) => void] {
  const tema = useSyncExternalStore(assinar, temaAtual, () => "claro" as Tema);
  const trocar = (t: Tema) => {
    try {
      localStorage.setItem(CHAVE, t);
    } catch {
      // Sem armazenamento: vale só enquanto a página estiver aberta.
    }
    ouvintes.forEach((o) => o());
  };
  return [tema, trocar];
}
