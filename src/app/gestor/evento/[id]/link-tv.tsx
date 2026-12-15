"use client";

import { useState, useTransition } from "react";
import { cx } from "@/components/ui";
import { novoLinkTV } from "./links-actions";

export function LinkTV({ tvToken, trocar }: { tvToken: string; trocar?: { eventId: string } }) {
  const [copiado, setCopiado] = useState(false);
  const [token, setToken] = useState(tvToken);
  const [aviso, setAviso] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();
  const caminho = `/tv/${token}`;

  function gerarNovo() {
    if (!trocar) return;
    if (!window.confirm("Gerar um link novo para a TV? A TV aberta com o link atual para de funcionar.")) return;
    iniciar(async () => {
      const r = await novoLinkTV(trocar.eventId);
      if (!r.ok) return setAviso(r.erro);
      setToken(r.token);
      setAviso("Link novo gerado. Abra a TV de novo com ele.");
    });
  }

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
      {trocar && (
        <button
          type="button"
          onClick={gerarNovo}
          disabled={pendente}
          className="min-h-11 px-2 text-sm font-semibold text-apagado underline underline-offset-4 hover:text-letra-i"
        >
          {pendente ? "Gerando…" : "Trocar link da TV"}
        </button>
      )}
      {aviso && <p className="w-full text-sm font-semibold text-letra-n">{aviso}</p>}
    </div>
  );
}
