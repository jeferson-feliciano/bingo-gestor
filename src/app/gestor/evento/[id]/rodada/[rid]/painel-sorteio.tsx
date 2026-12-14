"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { IndicadorConexao } from "@/components/indicador-conexao";
import { PainelNumeros } from "@/components/painel-numeros";
import { cx } from "@/components/ui";
import { numeroValido, rotuloNumero, type Formato } from "@/lib/engine";
import { useCanalEvento } from "@/lib/realtime/use-canal-evento";
import { desfazerUltimo, obterSorteios, registrarNumero, type ResultadoSorteio } from "../../../../actions";

interface Props {
  roundId: string;
  tvToken: string;
  formato: Formato;
  emAndamento: boolean;
  sorteiosIniciais: number[];
}

type Confirmacao = { tipo: "numero"; numero: number } | { tipo: "desfazer"; numero: number } | null;

export function PainelSorteio({ roundId, tvToken, formato, emAndamento, sorteiosIniciais }: Props) {
  const [sorteios, setSorteios] = useState(sorteiosIniciais);
  const [digitado, setDigitado] = useState("");
  const [aviso, setAviso] = useState<string | null>(null);
  const [confirmacao, setConfirmacao] = useState<Confirmacao>(null);
  const [enviando, iniciar] = useTransition();

  const atualizar = useCallback(() => {
    obterSorteios(roundId)
      .then((r) => r.ok && setSorteios(r.sorteios))
      .catch(() => {});
  }, [roundId]);
  const conexao = useCanalEvento(tvToken, atualizar);

  const ultimo = sorteios.at(-1);
  const maxDigitos = 2;

  const digitar = useCallback(
    (d: string) => {
      setAviso(null);
      setDigitado((atual) => (atual.length >= maxDigitos ? d : (atual + d).replace(/^0+/, "")));
    },
    [maxDigitos],
  );

  const lancar = useCallback(() => {
    const n = Number(digitado);
    if (!digitado) return;
    if (!numeroValido(formato, n)) {
      setAviso(`Número inválido. Use de 1 a ${formato}.`);
      return;
    }
    if (sorteios.includes(n)) {
      setAviso(`O ${n} já foi sorteado.`);
      return;
    }
    setConfirmacao({ tipo: "numero", numero: n });
  }, [digitado, formato, sorteios]);

  const aplicar = (r: ResultadoSorteio) => {
    if (r.sorteios) setSorteios(r.sorteios);
    if (!r.ok) setAviso(r.erro);
  };

  const confirmar = () => {
    if (!confirmacao) return;
    const atual = confirmacao;
    setConfirmacao(null);
    iniciar(async () => {
      try {
        if (atual.tipo === "numero") {
          aplicar(await registrarNumero(roundId, atual.numero));
          setDigitado("");
        } else {
          aplicar(await desfazerUltimo(roundId));
        }
      } catch {
        setAviso("Sem conexão com o servidor. Confira a internet e tente de novo.");
      }
    });
  };

  // Teclado físico (notebook): números, Backspace, Enter e Esc.
  useEffect(() => {
    if (!emAndamento) return;
    const onKey = (e: KeyboardEvent) => {
      if (confirmacao) {
        if (e.key === "Enter") confirmar();
        if (e.key === "Escape") setConfirmacao(null);
        return;
      }
      if (/^\d$/.test(e.key)) digitar(e.key);
      else if (e.key === "Backspace") setDigitado((d) => d.slice(0, -1));
      else if (e.key === "Enter") lancar();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      {/* Coluna 1: último número + teclado */}
      <div className="flex flex-col gap-4">
        <div className={`${cx.cartao} flex items-center justify-between gap-4`}>
          <div>
            <p className="text-sm font-medium text-slate-500">Último número</p>
            <p className="text-6xl font-black tabular-nums">
              {ultimo ? rotuloNumero(formato, ultimo) : "—"}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {sorteios.length} {sorteios.length === 1 ? "número sorteado" : "números sorteados"}
            </p>
          </div>
          <IndicadorConexao status={conexao} />
        </div>

        {emAndamento ? (
          <div className={`${cx.cartao} flex flex-col gap-3`}>
            <div
              className="flex h-20 items-center justify-center rounded-xl bg-slate-100 text-5xl font-black tabular-nums"
              aria-live="polite"
            >
              {digitado || <span className="text-2xl font-medium text-slate-400">Digite o número</span>}
            </div>
            {aviso && <p className={cx.erro}>{aviso}</p>}
            <div className="grid grid-cols-3 gap-2">
              {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
                <button
                  key={d}
                  onClick={() => digitar(d)}
                  className="h-16 rounded-xl bg-slate-100 text-3xl font-bold active:bg-slate-300"
                >
                  {d}
                </button>
              ))}
              <button
                onClick={() => setDigitado((d) => d.slice(0, -1))}
                className="h-16 rounded-xl bg-slate-100 text-2xl font-bold active:bg-slate-300"
                aria-label="Apagar"
              >
                ⌫
              </button>
              <button
                onClick={() => digitar("0")}
                className="h-16 rounded-xl bg-slate-100 text-3xl font-bold active:bg-slate-300"
              >
                0
              </button>
              <button
                onClick={lancar}
                disabled={!digitado || enviando}
                className="h-16 rounded-xl bg-emerald-600 text-xl font-bold text-white active:bg-emerald-700 disabled:opacity-40"
              >
                Lançar
              </button>
            </div>
            <button
              onClick={() => ultimo && setConfirmacao({ tipo: "desfazer", numero: ultimo })}
              disabled={!ultimo || enviando}
              className={cx.botaoSecundario}
            >
              ↶ Desfazer último número
            </button>
          </div>
        ) : (
          <div className={`${cx.cartao} text-slate-500`}>Rodada encerrada. Somente consulta.</div>
        )}
      </div>

      {/* Coluna 2: painel + histórico */}
      <div className="flex flex-col gap-4">
        <div className={cx.cartao}>
          <PainelNumeros formato={formato} sorteios={sorteios} />
        </div>
        <div className={cx.cartao}>
          <h2 className="mb-2 font-semibold">Ordem do sorteio</h2>
          {sorteios.length === 0 ? (
            <p className="text-sm text-slate-500">Nenhum número ainda.</p>
          ) : (
            <ol className="flex flex-wrap gap-1.5">
              {sorteios.map((n, i) => (
                <li
                  key={n}
                  className={`rounded-lg px-2 py-1 text-sm font-semibold tabular-nums ${
                    i === sorteios.length - 1 ? "bg-amber-400 text-slate-950" : "bg-slate-100"
                  }`}
                  title={`${i + 1}º número`}
                >
                  <span className="mr-1 text-xs font-normal text-slate-500">{i + 1}º</span>
                  {rotuloNumero(formato, n)}
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>

      {confirmacao && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center">
            <p className="text-slate-600">
              {confirmacao.tipo === "numero" ? "Confirmar número sorteado?" : "Desfazer o último número?"}
            </p>
            <p
              className={`my-4 text-7xl font-black tabular-nums ${
                confirmacao.tipo === "desfazer" ? "text-red-600 line-through" : ""
              }`}
            >
              {rotuloNumero(formato, confirmacao.numero)}
            </p>
            {confirmacao.tipo === "desfazer" && (
              <p className="mb-4 text-sm text-slate-500">
                Ele sai da TV e dos celulares, e os ganhadores são recalculados.
              </p>
            )}
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => setConfirmacao(null)} className={cx.botaoSecundario}>
                {confirmacao.tipo === "numero" ? "Corrigir" : "Cancelar"}
              </button>
              <button
                onClick={confirmar}
                autoFocus
                className={
                  confirmacao.tipo === "numero"
                    ? "rounded-xl bg-emerald-600 px-5 py-3 font-bold text-white"
                    : "rounded-xl bg-red-600 px-5 py-3 font-bold text-white"
                }
              >
                {confirmacao.tipo === "numero" ? "Confirmar" : "Desfazer"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
