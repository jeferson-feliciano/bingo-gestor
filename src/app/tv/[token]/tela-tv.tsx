"use client";

import { useCallback, useEffect, useState } from "react";
import { IndicadorConexao } from "@/components/indicador-conexao";
import { PainelNumeros } from "@/components/painel-numeros";
import { letraDoNumero } from "@/lib/engine";
import { corDoNumero } from "@/lib/cores";
import type { EstadoPublico } from "@/lib/estado-publico";
import { useCanalEvento, type StatusConexao } from "@/lib/realtime/use-canal-evento";
import { AVISO_DORMIDO_TV } from "@/lib/rotulos";
import { LinkCancelado } from "@/components/link-cancelado";

export function TelaTV({ token, estadoInicial }: { token: string; estadoInicial: EstadoPublico }) {
  const [estado, setEstado] = useState(estadoInicial);
  const [cancelado, setCancelado] = useState(false);

  const atualizar = useCallback(async () => {
    try {
      const r = await fetch(`/api/tv/${token}`, { cache: "no-store" });
      if (r.status === 404) setCancelado(true);
      if (r.ok) setEstado(await r.json());
    } catch {
      // Sem rede: mantém o último estado; o indicador mostra "Reconectando".
    }
  }, [token]);
  const conexao = useCanalEvento(token, atualizar, 10000);

  if (cancelado) {
    return (
      <div className="flex min-h-dvh flex-col bg-[#0b0d1f] text-white">
        <LinkCancelado grande />
      </div>
    );
  }
  return <VisualTV estado={estado} conexao={conexao} />;
}

/** Parte visual da TV, sem dados de rede (facilita testes e demonstração). */
export function VisualTV({ estado, conexao }: { estado: EstadoPublico; conexao: StatusConexao }) {
  const { evento, rodada, sorteios } = estado;
  const ultimo = sorteios.at(-1);
  const anteriores = sorteios.slice(-6, -1).reverse();
  const tem75 = evento.formato.layout === "75";
  const [telaCheia, setTelaCheia] = useState(false);

  // Anúncio do ganhador: aparece por 25 s depois da confirmação.
  const ultimoGanhador = [...estado.ganhadores].sort((a, b) => b.em.localeCompare(a.em))[0];
  const [anuncioVisivel, setAnuncioVisivel] = useState(false);
  useEffect(() => {
    if (!ultimoGanhador?.em) return;
    const restante = 25000 - (Date.now() - Date.parse(ultimoGanhador.em));
    if (restante <= 0) return;
    const mostrar = setTimeout(() => setAnuncioVisivel(true), 0);
    const esconder = setTimeout(() => setAnuncioVisivel(false), restante);
    return () => {
      clearTimeout(mostrar);
      clearTimeout(esconder);
    };
  }, [ultimoGanhador?.em]);

  useEffect(() => {
    const f = () => setTelaCheia(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", f);
    return () => document.removeEventListener("fullscreenchange", f);
  }, []);

  return (
    <div className="relative flex h-dvh flex-col overflow-hidden bg-slate-950 text-white">
      {/* Topo */}
      <header className="flex items-center justify-between gap-[2vw] border-b border-white/10 px-[2.5vw] py-[1.6vh]">
        <div className="min-w-0">
          <p className="truncate text-[1.6vw] font-bold text-slate-300">{evento.nome}</p>
          {rodada && (
            <p className="text-[2.4vw] font-black leading-tight">
              Rodada {rodada.ordem} · <span className="text-amber-400">{rodada.rotuloPadrao}</span>
            </p>
          )}
        </div>
        {rodada?.premioDaVez && rodada.status === "em_andamento" && (
          <div className="min-w-0 rounded-2xl bg-white/10 px-[1.6vw] py-[1vh] text-right">
            <p className="text-[1.2vw] font-semibold uppercase tracking-wider text-slate-300">
              Valendo o {rodada.premioDaVez.posicao}º prêmio
              {rodada.qtdPremios > 1 && ` de ${rodada.qtdPremios}`}
            </p>
            {rodada.premioDaVez.descricao && (
              <p className="truncate text-[2vw] font-black text-emerald-400">{rodada.premioDaVez.descricao}</p>
            )}
          </div>
        )}
      </header>

      {!rodada ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-[2vh] text-center">
          <p className="text-[5vw] font-black">Bingo!</p>
          <p className="text-[2.2vw] text-slate-400">Aguardando o início da rodada…</p>
        </div>
      ) : (
        <main className="grid min-h-0 flex-1 grid-cols-[38fr_62fr] gap-[2.5vw] px-[2.5vw] py-[2.5vh]">
          {/* Último número + anteriores */}
          <section className="flex flex-col items-center justify-center gap-[2.4vh]">
            <p className="text-[1.6vw] font-bold uppercase tracking-[0.3em] text-slate-400">Último número</p>
            {ultimo ? (
              <div
                key={ultimo}
                className="animar-bola flex aspect-square w-[30vw] max-w-[50vh] flex-col items-center justify-center rounded-full text-white"
                style={{
                  backgroundColor: corDoNumero(evento.formato, ultimo),
                  boxShadow: `inset 0 -1.6vw 0 rgba(0,0,0,0.15), 0 0 8vw ${corDoNumero(evento.formato, ultimo)}55`,
                }}
              >
                {tem75 && <span className="text-[5vw] font-black leading-none opacity-85">{letraDoNumero(evento.formato, ultimo)}</span>}
                <span className="text-[13vw] font-black leading-[0.9] tabular-nums">{ultimo}</span>
              </div>
            ) : (
              <div className="flex aspect-square w-[30vw] max-w-[50vh] items-center justify-center rounded-full border-4 border-dashed border-white/20 text-[2vw] text-slate-500">
                Aguardando o 1º número
              </div>
            )}
            {anteriores.length > 0 && (
              <div className="flex items-center gap-[1vw]">
                {anteriores.map((n, i) => (
                  <span
                    key={n}
                    className="flex aspect-square w-[5.2vw] flex-col items-center justify-center rounded-full font-black tabular-nums text-white"
                    style={{ opacity: 1 - i * 0.15, backgroundColor: corDoNumero(evento.formato, n) }}
                  >
                    {tem75 && <span className="text-[1vw] leading-none opacity-85">{letraDoNumero(evento.formato, n)}</span>}
                    <span className="text-[2.1vw] leading-none">{n}</span>
                  </span>
                ))}
              </div>
            )}
            <p className="text-[1.4vw] text-slate-400">
              {sorteios.length} {sorteios.length === 1 ? "número sorteado" : "números sorteados"}
            </p>
            {estado.ganhadores.length > 0 && (
              <ol className="flex w-full max-w-[30vw] flex-col gap-[0.6vh]">
                {estado.ganhadores.map((g) => (
                  <li
                    key={g.posicao}
                    className="flex items-center gap-[0.8vw] rounded-xl bg-white/8 px-[1vw] py-[0.8vh] text-[1.3vw]"
                  >
                    <span className="font-black text-amber-400">{g.posicao}º</span>
                    <span className="truncate font-bold">{g.nome}</span>
                    {g.descricao && <span className="truncate text-slate-400">{g.descricao}</span>}
                  </li>
                ))}
              </ol>
            )}
          </section>

          {/* Painel */}
          <section className="flex flex-col justify-center">
            <PainelNumeros formato={evento.formato} sorteios={sorteios} variante="tv" />
          </section>
        </main>
      )}

      {anuncioVisivel && ultimoGanhador && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-[2vh] bg-slate-950/90 text-center backdrop-blur-sm">
          <p className="animar-bola text-[11vw] font-black leading-none tracking-tight">
            <span style={{ color: "#2f6bff" }}>B</span>
            <span style={{ color: "#e6366f" }}>I</span>
            <span style={{ color: "#11a683" }}>N</span>
            <span style={{ color: "#f59e0b" }}>G</span>
            <span style={{ color: "#7a4beb" }}>O</span>!
          </p>
          <p className="text-[5vw] font-black">{ultimoGanhador.nome}</p>
          <p className="text-[2.4vw] font-semibold text-slate-300">
            {ultimoGanhador.posicao}º prêmio{ultimoGanhador.descricao ? `: ${ultimoGanhador.descricao}` : ""}
          </p>
        </div>
      )}

      {/* Rodapé */}
      <footer className="flex items-center justify-between border-t border-white/10 px-[2.5vw] py-[1.4vh]">
        <p className="text-[1.5vw] font-semibold text-slate-300">
          {rodada?.status === "encerrada"
            ? "Rodada encerrada. Obrigado por jogar!"
            : rodada
              ? AVISO_DORMIDO_TV[rodada.modoDormido]
              : ""}
        </p>
        <div className="flex items-center gap-4">
          <IndicadorConexao status={conexao} escuro />
          {!telaCheia && (
            <button
              onClick={() => document.documentElement.requestFullscreen?.().catch(() => {})}
              className="rounded-lg bg-white/10 px-3 py-1.5 text-sm text-slate-200 hover:bg-white/20"
            >
              Tela cheia
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}
