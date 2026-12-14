"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { cx } from "@/components/ui";
import { encerrarRodada, excluirRodada, iniciarRodada, type EstadoForm } from "../../actions";

interface Props {
  eventId: string;
  roundId: string;
  status: "rascunho" | "em_andamento" | "encerrada";
}

export function AcoesRodada({ eventId, roundId, status }: Props) {
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);

  const executar = (fn: (id: string) => Promise<EstadoForm>, confirmar?: string) => {
    if (confirmar && !window.confirm(confirmar)) return;
    setErro(null);
    iniciar(async () => {
      const r = await fn(roundId);
      if (r?.erro) setErro(r.erro);
    });
  };

  return (
    <div className="flex shrink-0 flex-col gap-2 sm:items-end">
      <div className="flex flex-wrap gap-2 sm:justify-end">
        {status === "rascunho" && (
          <>
            <button
              disabled={pendente}
              onClick={() => executar(excluirRodada, "Excluir esta rodada?")}
              className={cx.botaoPerigo}
            >
              Excluir
            </button>
            <button disabled={pendente} onClick={() => executar(iniciarRodada)} className={cx.botao}>
              {pendente ? "Iniciando…" : "Iniciar rodada"}
            </button>
          </>
        )}
        {status === "em_andamento" && (
          <>
            <button
              disabled={pendente}
              onClick={() =>
                executar(
                  encerrarRodada,
                  "Encerrar a rodada agora? Os prêmios que ainda não saíram ficarão sem ganhador.",
                )
              }
              className={cx.botaoPerigo}
            >
              Encerrar
            </button>
            <Link
              href={`/gestor/evento/${eventId}/rodada/${roundId}`}
              className={cx.botaoVivo}
            >
              Abrir sorteio
            </Link>
          </>
        )}
        {status === "encerrada" && (
          <Link href={`/gestor/evento/${eventId}/rodada/${roundId}`} className={cx.botaoSecundario}>
            Ver números
          </Link>
        )}
      </div>
      {erro && <p className={cx.erro}>{erro}</p>}
    </div>
  );
}
