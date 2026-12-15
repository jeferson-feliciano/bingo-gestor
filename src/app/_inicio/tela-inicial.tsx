"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Bola } from "@/components/bola";
import { Logo } from "@/components/logo";
import { FORMATO_PADRAO } from "@/lib/engine";
import { Bolinhas, type BolinhasApi } from "./bolinhas";
import { useTema } from "./tema";

const RECURSOS = [
  {
    titulo: "Tela da TV",
    texto: "O último número em destaque e o painel completo, ao vivo para o salão inteiro.",
    cor: "bg-letra-b",
  },
  {
    titulo: "Cartela no celular",
    texto: "Cada participante abre a própria cartela pelo QR code e marca junto.",
    cor: "bg-letra-i",
  },
  {
    titulo: "Bingo conferido na hora",
    texto: "O sistema avisa quem fechou, até quem não percebeu, e controla os prêmios.",
    cor: "bg-letra-n",
  },
];

function IconeTema({ escuro }: { escuro: boolean }) {
  return escuro ? (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <circle cx="12" cy="12" r="4.5" />
      <path d="M12 2v2.5M12 19.5V22M4.2 4.2l1.8 1.8M18 18l1.8 1.8M2 12h2.5M19.5 12H22M4.2 19.8 6 18M18 6l1.8-1.8" strokeLinecap="round" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z" strokeLinejoin="round" />
    </svg>
  );
}

export function TelaInicial() {
  const [tema, setTema] = useTema();
  const escuro = tema === "escuro";
  const bolinhas = useRef<BolinhasApi>(null);
  const [sorteados, setSorteados] = useState<number[]>([]);

  function sortear() {
    const restam = Array.from({ length: 75 }, (_, i) => i + 1).filter((n) => !sorteados.includes(n));
    if (!restam.length) return;
    const n = restam[Math.floor(Math.random() * restam.length)];
    setSorteados((s) => [...s, n]);
    bolinhas.current?.soltar(n);
  }

  const ultimo = sorteados.at(-1);
  const acabou = sorteados.length === 75;

  return (
    <div
      className={`${escuro ? "tema-escuro" : ""} flex min-h-dvh flex-1 flex-col bg-nevoa text-tinta transition-colors duration-300`}
    >
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
        <Logo />
        <button
          type="button"
          onClick={() => setTema(escuro ? "claro" : "escuro")}
          className="flex min-h-11 items-center gap-2 rounded-full border-[1.5px] border-traco bg-papel px-3.5 text-sm font-semibold text-apagado transition-colors hover:text-tinta"
          aria-label={escuro ? "Usar tema claro" : "Usar tema escuro"}
        >
          <IconeTema escuro={escuro} />
          <span className="hidden sm:inline">{escuro ? "Tema claro" : "Tema escuro"}</span>
        </button>
      </header>

      <main className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 items-center gap-8 px-4 pb-10 sm:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-12 lg:pb-16">
        <div className="flex flex-col gap-6 lg:py-10">
          <h1 className="text-[40px] leading-[1.02] font-extrabold tracking-tight sm:text-6xl">
            Bingo no salão, números na TV.
          </h1>
          <p className="max-w-md text-lg text-apagado">
            Você canta o número e o sistema confere todas as cartelas, mostra a bola na TV e no celular de quem joga.
          </p>
          <Link
            href="/login"
            className="flex min-h-14 items-center justify-center rounded-campo bg-letra-b px-7 text-lg font-bold text-white shadow-[inset_0_-4px_0_rgba(0,0,0,0.18)] transition-transform hover:-translate-y-0.5 active:translate-y-0 sm:self-start"
          >
            Entrar como gestor
          </Link>
        </div>

        <div className="flex flex-col gap-3">
          <div className="relative h-[300px] overflow-hidden rounded-painel border-[1.5px] border-traco bg-papel sm:h-[380px] lg:h-[440px]">
            <Bolinhas ref={bolinhas} escuro={escuro} />
            <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-4">
              <p className="max-w-[16rem] text-sm text-apagado">Arraste uma bola e solte. Toque no vazio para elas pularem.</p>
            </div>
          </div>

          <section
            className="flex items-center gap-4 rounded-painel border-[1.5px] border-traco bg-papel p-4"
            aria-label="Experimente o sorteio"
          >
            <div className="flex h-[72px] w-[72px] shrink-0 items-center justify-center">
              {ultimo ? (
                <Bola key={ultimo} formato={FORMATO_PADRAO["75"]} numero={ultimo} tamanho={72} className="cai-e-quica" />
              ) : (
                <span className="flex h-[72px] w-[72px] items-center justify-center rounded-full border-[1.5px] border-dashed border-traco text-xs text-apagado">
                  ?
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-bold">{ultimo ? "Saiu!" : "Experimente sortear"}</p>
              <p className="text-sm text-apagado" aria-live="polite">
                {sorteados.length
                  ? `${sorteados.length} de 75 já saíram. A bola cai junto com as outras.`
                  : "Cada número sorteado cai no meio das bolinhas."}
              </p>
              {sorteados.length > 1 && (
                <div className="mt-2 flex gap-1 overflow-hidden" aria-hidden>
                  {sorteados
                    .slice(-9, -1)
                    .reverse()
                    .map((n) => (
                      <Bola key={n} formato={FORMATO_PADRAO["75"]} numero={n} tamanho={24} />
                    ))}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={acabou ? () => setSorteados([]) : sortear}
              className="min-h-12 shrink-0 rounded-campo border-[1.5px] border-traco bg-nevoa px-4 font-bold transition-colors hover:border-letra-b hover:text-letra-b"
            >
              {acabou ? "Recomeçar" : "Sortear"}
            </button>
          </section>
        </div>

        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:col-span-2">
          {RECURSOS.map((r) => (
            <li key={r.titulo} className="rounded-painel border-[1.5px] border-traco bg-papel p-5">
              <span className={`mb-3 block h-3 w-3 rounded-full ${r.cor}`} aria-hidden />
              <p className="font-bold">{r.titulo}</p>
              <p className="mt-1 text-sm text-apagado">{r.texto}</p>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
