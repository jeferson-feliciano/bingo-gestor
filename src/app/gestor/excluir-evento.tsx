"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { cx } from "@/components/ui";
import { excluirEvento } from "./actions";

/** Botão de excluir evento, com confirmação digitando o nome. */
export function ExcluirEvento({
  eventId,
  nome,
  variante = "icone",
}: {
  eventId: string;
  nome: string;
  variante?: "icone" | "botao";
}) {
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const [digitado, setDigitado] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();
  const confere = digitado.trim().toLowerCase() === nome.trim().toLowerCase();

  const confirmar = () =>
    iniciar(async () => {
      const r = await excluirEvento(eventId);
      if (r?.erro) setErro(r.erro);
      else {
        setAberto(false);
        router.push("/gestor");
        router.refresh();
      }
    });

  return (
    <>
      {variante === "icone" ? (
        <button
          type="button"
          onClick={() => setAberto(true)}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-campo text-apagado transition-colors hover:bg-letra-i/10 hover:text-letra-i"
          aria-label={`Excluir o evento ${nome}`}
          title="Excluir evento"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path
              d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      ) : (
        <button type="button" onClick={() => setAberto(true)} className={cx.botaoPerigo}>
          Excluir evento
        </button>
      )}

      {aberto && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-tinta/55 p-3 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Excluir evento"
        >
          <div className="w-full max-w-md rounded-painel bg-papel p-6">
            <h2 className="text-xl font-extrabold tracking-tight">Excluir “{nome}”?</h2>
            <p className="mt-2 text-apagado">
              Somem junto todas as rodadas, cartelas, participantes, números sorteados e fotos deste evento. Não
              dá para desfazer.
            </p>
            <label className="mt-5 flex flex-col gap-2">
              <span className={cx.rotulo}>Digite o nome do evento para confirmar</span>
              <input
                value={digitado}
                onChange={(e) => setDigitado(e.target.value)}
                placeholder={nome}
                className={cx.campo}
                autoFocus
              />
            </label>
            {erro && <p className={`${cx.erro} mt-4`}>{erro}</p>}
            <div className="mt-6 grid grid-cols-2 gap-3">
              <button type="button" onClick={() => setAberto(false)} className={cx.botaoSecundario}>
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmar}
                disabled={!confere || pendente}
                className="min-h-12 rounded-campo bg-letra-i font-bold text-white disabled:opacity-40"
              >
                {pendente ? "Excluindo…" : "Excluir"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
