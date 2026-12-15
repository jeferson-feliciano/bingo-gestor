"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { Bola } from "@/components/bola";
import { IndicadorConexao } from "@/components/indicador-conexao";
import { PainelNumeros } from "@/components/painel-numeros";
import { cx } from "@/components/ui";
import { corDoNumero } from "@/lib/cores";
import { comoFormato, letraDoNumero, numeroValido, type Formato } from "@/lib/engine";
import { useCanalEvento } from "@/lib/realtime/use-canal-evento";
import type { PainelJogo } from "@/lib/painel-jogo";
import { desfazerUltimo, registrarNumero, type ResultadoSorteio } from "../../../../actions";
import { obterPainel } from "../../../../jogo-actions";
import { AbasJogo, CentralJogo, PremiosRodada } from "./central-jogo";

interface Props {
  roundId: string;
  tvToken: string;
  formato: Formato;
  painelInicial: PainelJogo;
}

type Confirmacao = { tipo: "numero"; numero: number } | { tipo: "desfazer"; numero: number } | null;

const TECLAS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

export function PainelSorteio({ roundId, tvToken, formato, painelInicial }: Props) {
  const [painel, setPainel] = useState(painelInicial);
  const sorteios = painel.sorteios;
  const emAndamento = painel.status === "em_andamento";
  const [digitado, setDigitado] = useState("");
  const [aviso, setAviso] = useState<string | null>(null);
  const [confirmacao, setConfirmacao] = useState<Confirmacao>(null);
  const [enviando, iniciar] = useTransition();

  const atualizar = useCallback(() => {
    obterPainel(roundId)
      .then((p) => p && setPainel(p))
      .catch(() => {});
  }, [roundId]);
  const conexao = useCanalEvento(tvToken, atualizar);

  const ultimo = sorteios.at(-1);
  const n = Number(digitado);
  const valido = digitado !== "" && numeroValido(formato, n) && !sorteios.includes(n);
  const corDigitado = valido ? corDoNumero(formato, n) : undefined;

  const digitar = useCallback((d: string) => {
    setAviso(null);
    setDigitado((atual) => (atual.length >= 2 ? d : (atual + d).replace(/^0+/, "")));
  }, []);

  const lancar = useCallback(() => {
    if (!digitado) return;
    if (!numeroValido(formato, n)) {
      setAviso(`Use um número de 1 a ${formato.maximo}.`);
      return;
    }
    if (sorteios.includes(n)) {
      setAviso(`O ${n} já saiu nesta rodada.`);
      return;
    }
    setConfirmacao({ tipo: "numero", numero: n });
  }, [digitado, formato, n, sorteios]);

  const aplicar = (r: ResultadoSorteio) => {
    if (r.sorteios) setPainel((p) => ({ ...p, sorteios: r.sorteios! }));
    if (!r.ok) setAviso(r.erro);
    // Recalcula alertas, ranking e prêmios com o número novo.
    atualizar();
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

  const baseTecla =
    "h-16 rounded-campo border-[1.5px] border-traco bg-papel font-bold transition-colors active:scale-[0.97] active:bg-nevoa";
  const tecla = `${baseTecla} numeros text-[28px]`;

  const premioDaVez = painel.premios.find((p) => p.posicao === painel.proximaPosicao);

  return (
    <div className="flex flex-col gap-5">
      {emAndamento ? (
        <p className="rounded-campo bg-letra-n/10 px-4 py-3 font-semibold text-letra-n">
          {premioDaVez
            ? `Valendo o ${premioDaVez.posicao}º de ${painel.premios.length} ${painel.premios.length === 1 ? "prêmio" : "prêmios"}${
                premioDaVez.descricao ? `: ${premioDaVez.descricao}` : ""
              }`
            : "Todos os prêmios entregues."}
        </p>
      ) : (
        <p className="rounded-campo bg-nevoa px-4 py-3 font-semibold text-apagado">
          Rodada encerrada{painel.premios.every((p) => p.ganhador) ? ": todos os prêmios foram entregues." : "."}
        </p>
      )}

      <CentralJogo roundId={roundId} formato={formato} painel={painel} onPainel={setPainel} />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)]">
        <div className="flex flex-col gap-5">
          {/* Último número */}
          <div className={`${cx.painel} flex items-center gap-5 p-5`}>
            {ultimo ? (
              <Bola key={ultimo} formato={formato} numero={ultimo} tamanho={96} animar />
            ) : (
              <span className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full border-[1.5px] border-dashed border-traco text-center text-xs text-apagado">
                Nenhum
                <br />
                ainda
              </span>
            )}
            <div className="min-w-0">
              <p className="text-sm text-apagado">Último número</p>
              <p className="numeros text-2xl font-extrabold">
                {sorteios.length} {sorteios.length === 1 ? "saiu" : "saíram"}
              </p>
              <div className="mt-1">
                <IndicadorConexao status={conexao} />
              </div>
            </div>
          </div>

          {/* Teclado */}
          {emAndamento ? (
            <div className={`${cx.painel} flex flex-col gap-3 p-4 sm:p-5`}>
              <div
                className="numeros flex h-20 items-center justify-center gap-3 rounded-campo text-5xl font-extrabold transition-colors"
                style={{
                  backgroundColor: corDigitado ? `${corDigitado}1a` : "var(--color-nevoa)",
                  color: corDigitado ?? "var(--color-tinta)",
                }}
                aria-live="polite"
              >
                {digitado ? (
                  <>
                    {comoFormato(formato).layout === "75" && valido && (
                      <span className="text-3xl opacity-80">{letraDoNumero(formato, n)}</span>
                    )}
                    {digitado}
                  </>
                ) : (
                  <span className="text-xl font-medium text-apagado">Digite o número que saiu</span>
                )}
              </div>
              {aviso && <p className={cx.erro}>{aviso}</p>}
              <div className="grid grid-cols-3 gap-2">
                {TECLAS.map((d) => (
                  <button key={d} onClick={() => digitar(d)} className={tecla}>
                    {d}
                  </button>
                ))}
                <button
                  onClick={() => setDigitado((d) => d.slice(0, -1))}
                  className={`${baseTecla} text-base text-apagado`}
                  aria-label="Apagar"
                >
                  Apagar
                </button>
                <button onClick={() => digitar("0")} className={tecla}>
                  0
                </button>
                <button
                  onClick={lancar}
                  disabled={!digitado || enviando}
                  className="h-16 rounded-campo text-xl font-bold text-white transition-colors disabled:opacity-40"
                  style={{ backgroundColor: corDigitado ?? "var(--color-tinta)" }}
                >
                  Lançar
                </button>
              </div>
              <button
                onClick={() => ultimo && setConfirmacao({ tipo: "desfazer", numero: ultimo })}
                disabled={!ultimo || enviando}
                className={`${cx.botaoSecundario} mt-1`}
              >
                Desfazer o último número
              </button>
            </div>
          ) : (
            <div className={`${cx.painel} p-5 text-apagado`}>Rodada encerrada. Aqui é só consulta.</div>
          )}
        </div>

        <div className="flex flex-col gap-5">
          <div className={`${cx.painel} p-4 sm:p-5`}>
            <h2 className="mb-3 font-bold">Prêmios</h2>
            <PremiosRodada roundId={roundId} painel={painel} formato={formato} onPainel={setPainel} />
          </div>
          <div className={`${cx.painel} p-4 sm:p-5`}>
            <AbasJogo roundId={roundId} formato={formato} painel={painel} onPainel={setPainel} />
          </div>
          <div className={`${cx.painel} p-4 sm:p-5`}>
            <PainelNumeros formato={formato} sorteios={sorteios} />
          </div>
          <div className={`${cx.painel} p-4 sm:p-5`}>
            <h2 className="mb-3 font-bold">Ordem do sorteio</h2>
            {sorteios.length === 0 ? (
              <p className="text-sm text-apagado">Os números aparecem aqui na ordem em que saírem.</p>
            ) : (
              <ol className="flex flex-wrap gap-1.5">
                {sorteios.map((num, i) => (
                  <li key={num} title={`${i + 1}º número`}>
                    <Bola
                      formato={formato}
                      numero={num}
                      tamanho={38}
                      className={i === sorteios.length - 1 ? "ring-2 ring-tinta ring-offset-2" : ""}
                    />
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>

        {confirmacao && (
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-tinta/55 p-3 sm:items-center sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-label={confirmacao.tipo === "numero" ? "Confirmar número" : "Desfazer número"}
          >
            <div className="w-full max-w-sm rounded-painel bg-papel p-6 text-center">
              <p className="font-semibold text-apagado">
                {confirmacao.tipo === "numero" ? "Confirma o número sorteado?" : "Desfazer este número?"}
              </p>
              <div className="my-6 flex justify-center">
                <Bola
                  formato={formato}
                  numero={confirmacao.numero}
                  tamanho={150}
                  animar={confirmacao.tipo === "numero"}
                  className={confirmacao.tipo === "desfazer" ? "opacity-40 grayscale" : ""}
                />
              </div>
              {confirmacao.tipo === "desfazer" && (
                <p className="mb-5 text-sm text-apagado">
                  Ele sai da TV e dos celulares, e os ganhadores são recalculados.
                </p>
              )}
              <div className="grid grid-cols-2 gap-3">
                <button onClick={() => setConfirmacao(null)} className={cx.botaoSecundario}>
                  {confirmacao.tipo === "numero" ? "Corrigir" : "Manter"}
                </button>
                <button
                  onClick={confirmar}
                  autoFocus
                  className="min-h-12 rounded-campo font-bold text-white"
                  style={{
                    backgroundColor:
                      confirmacao.tipo === "numero" ? corDoNumero(formato, confirmacao.numero) : "var(--color-letra-i)",
                  }}
                >
                  {confirmacao.tipo === "numero" ? "Confirmar" : "Desfazer"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
