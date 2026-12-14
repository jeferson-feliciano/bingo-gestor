"use client";

import { useState } from "react";
import { cx } from "@/components/ui";

export function LinkTV({ tvToken }: { tvToken: string }) {
  const [copiado, setCopiado] = useState(false);
  const caminho = `/tv/${tvToken}`;

  async function copiar() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${caminho}`);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      window.prompt("Copie o link da TV:", `${window.location.origin}${caminho}`);
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      <a href={caminho} target="_blank" rel="noreferrer" className={cx.botaoSecundario}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
          <rect x="2.5" y="4" width="19" height="13" rx="2.5" stroke="currentColor" strokeWidth="2" />
          <path d="M8 21h8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        Abrir tela da TV
      </a>
      <button type="button" onClick={copiar} className={cx.botaoSecundario}>
        {copiado ? "Link copiado" : "Copiar link da TV"}
      </button>
    </div>
  );
}
