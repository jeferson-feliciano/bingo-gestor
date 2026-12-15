"use client";

import { useState, useTransition } from "react";
import { QrParticipante } from "@/components/qr-participante";
import { cx } from "@/components/ui";
import { excluirCartela } from "./actions";

export interface ParticipanteComCartelas {
  id: string;
  nome: string;
  token: string;
  cartelas: { codigo: string; serial: string | null }[];
}

export function ListaCartelas({
  eventId,
  participantes,
  cartelaDigital,
  podeExcluir,
}: {
  eventId: string;
  participantes: ParticipanteComCartelas[];
  cartelaDigital: boolean;
  podeExcluir: boolean;
}) {
  const [busca, setBusca] = useState("");
  const [qr, setQr] = useState<ParticipanteComCartelas | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();

  const termo = busca.trim().toLowerCase();
  const filtrados = termo
    ? participantes.filter(
        (p) =>
          p.nome.toLowerCase().includes(termo) ||
          p.cartelas.some((c) => c.codigo.toLowerCase().includes(termo) || c.serial?.toLowerCase().includes(termo)),
      )
    : participantes;

  const excluir = (codigo: string) => {
    if (!window.confirm(`Excluir a cartela ${codigo}?`)) return;
    iniciar(async () => {
      setErro(null);
      const r = await excluirCartela(eventId, codigo);
      if (r.erro) setErro(r.erro);
    });
  };

  if (!participantes.length) {
    return (
      <div className={`${cx.painel} p-8 text-apagado`}>
        Nenhuma cartela cadastrada ainda. Use Cadastrar cartela quando for entregar a primeira.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <input
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
        placeholder="Buscar por nome, código ou série"
        className={cx.campo}
        type="search"
      />
      {erro && <p className={cx.erro}>{erro}</p>}
      <ul className={`${cx.painel} divide-y-[1.5px] divide-traco`}>
        {filtrados.map((p) => (
          <li key={p.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="wrap-anywhere text-lg font-bold">{p.nome}</p>
              <ul className="mt-1 flex flex-wrap gap-1.5">
                {p.cartelas.map((c) => (
                  <li
                    key={c.codigo}
                    className="numeros inline-flex items-center gap-1.5 rounded-full bg-nevoa py-1 pr-1 pl-3 text-sm font-semibold"
                  >
                    {c.codigo}
                    {c.serial && <span className="font-normal text-apagado">série {c.serial}</span>}
                    {podeExcluir && (
                      <button
                        type="button"
                        onClick={() => excluir(c.codigo)}
                        disabled={pendente}
                        className="flex h-6 w-6 items-center justify-center rounded-full text-apagado hover:bg-letra-i/15 hover:text-letra-i"
                        aria-label={`Excluir cartela ${c.codigo}`}
                      >
                        ×
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
            {cartelaDigital && (
              <button type="button" onClick={() => setQr(p)} className={cx.botaoSecundario}>
                Mostrar QR code
              </button>
            )}
          </li>
        ))}
        {!filtrados.length && <li className="px-5 py-6 text-apagado">Ninguém encontrado com “{busca}”.</li>}
      </ul>

      {qr && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-tinta/55 p-3 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`QR code de ${qr.nome}`}
        >
          <div className="flex w-full max-w-sm flex-col items-center gap-4 rounded-painel bg-papel p-6 text-center">
            <p className="text-xl font-extrabold">{qr.nome}</p>
            <QrParticipante token={qr.token} />
            <button type="button" onClick={() => setQr(null)} className={`${cx.botao} w-full`}>
              Fechar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
