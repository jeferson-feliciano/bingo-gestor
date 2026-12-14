"use client";

import { useCallback, useMemo, useState, useSyncExternalStore } from "react";
import { Bola } from "@/components/bola";
import { IndicadorConexao } from "@/components/indicador-conexao";
import { Logo } from "@/components/logo";
import { cx } from "@/components/ui";
import { HEX_LETRA, letraDaCor, type Letra } from "@/lib/cores";
import { comoFormato, LETRAS_BINGO, numerosEsquecidos, type Grade } from "@/lib/engine";
import { useCanalEvento } from "@/lib/realtime/use-canal-evento";
import type { DadosParticipante } from "@/lib/server/participante";

type Marcas = Record<string, number[]>;

// Marcas ficam no próprio celular (localStorage), com cópia em memória se o navegador bloquear.
const memoria = new Map<string, string>();
const ouvintes = new Set<() => void>();

function chave(token: string) {
  return `bingo:marcas:${token}`;
}

function lerTexto(token: string): string {
  try {
    return window.localStorage.getItem(chave(token)) ?? memoria.get(token) ?? "{}";
  } catch {
    return memoria.get(token) ?? "{}";
  }
}

function salvarMarcas(token: string, marcas: Marcas) {
  const texto = JSON.stringify(marcas);
  memoria.set(token, texto);
  try {
    window.localStorage.setItem(chave(token), texto);
  } catch {
    // Navegador sem armazenamento: as marcas ficam só nesta visita.
  }
  ouvintes.forEach((f) => f());
}

function assinar(f: () => void) {
  ouvintes.add(f);
  return () => ouvintes.delete(f);
}

function useMarcas(token: string): Marcas {
  const texto = useSyncExternalStore(
    assinar,
    () => lerTexto(token),
    () => "{}",
  );
  return useMemo(() => {
    try {
      return JSON.parse(texto) as Marcas;
    } catch {
      return {};
    }
  }, [texto]);
}

export function TelaParticipante({ token, inicial }: { token: string; inicial: DadosParticipante }) {
  const [dados, setDados] = useState(inicial);
  const marcas = useMarcas(token);

  const atualizar = useCallback(async () => {
    try {
      const r = await fetch(`/api/p/${token}`, { cache: "no-store" });
      if (r.ok) setDados(await r.json());
    } catch {
      // Sem rede: mantém o último estado.
    }
  }, [token]);
  const conexao = useCanalEvento(dados.evento.tvToken, atualizar, 10000);

  const { evento, estado, cartelas } = dados;
  const formato = evento.formato;
  const sorteios = estado.sorteios;
  const ultimo = sorteios.at(-1);
  const rodada = estado.rodada;
  const emAndamento = rodada?.status === "em_andamento";

  const alternar = (codigo: string, n: number) => {
    const lista = new Set(marcas[codigo] ?? []);
    if (lista.has(n)) lista.delete(n);
    else lista.add(n);
    salvarMarcas(token, { ...marcas, [codigo]: [...lista] });
  };

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 py-5">
      <header className="flex items-center justify-between">
        <Logo />
        <IndicadorConexao status={conexao} />
      </header>

      <div>
        <p className="text-apagado">{evento.nome}</p>
        <h1 className="text-2xl font-extrabold tracking-tight">Olá, {dados.nome.split(" ")[0]}!</h1>
      </div>

      <section className={`${cx.painel} flex items-center gap-4 p-4`}>
        {ultimo && emAndamento ? (
          <Bola key={ultimo} formato={formato} numero={ultimo} tamanho={84} animar />
        ) : (
          <span className="flex h-[84px] w-[84px] shrink-0 items-center justify-center rounded-full border-[1.5px] border-dashed border-traco text-center text-xs text-apagado">
            Aguarde
          </span>
        )}
        <div className="min-w-0">
          {rodada && emAndamento ? (
            <>
              <p className="text-sm text-apagado">Rodada {rodada.ordem}</p>
              <p className="font-extrabold leading-tight">{rodada.rotuloPadrao}</p>
              {rodada.premioDaVez && (
                <p className="mt-1 text-sm font-semibold text-letra-n">
                  Valendo o {rodada.premioDaVez.posicao}º prêmio
                  {rodada.premioDaVez.descricao ? `: ${rodada.premioDaVez.descricao}` : ""}
                </p>
              )}
            </>
          ) : (
            <p className="font-semibold">
              {rodada?.status === "encerrada" ? "Rodada encerrada. Aguarde a próxima." : "A rodada ainda não começou."}
            </p>
          )}
        </div>
      </section>

      {estado.ganhadores.length > 0 && (
        <section className={`${cx.painel} p-4`}>
          <h2 className="mb-2 font-bold">Ganhadores da rodada</h2>
          <ol className="flex flex-col gap-1 text-sm">
            {estado.ganhadores.map((g) => (
              <li key={g.posicao}>
                <span className="font-bold">{g.posicao}º</span> {g.nome}
                {g.descricao && <span className="text-apagado">: {g.descricao}</span>}
              </li>
            ))}
          </ol>
        </section>
      )}

      <p className="text-sm text-apagado">
        Toque nos números para marcar, ou marque no papel. Toque de novo para desmarcar.
      </p>

      {cartelas.map((c) => {
        const marcados = new Set(c.grade.flat().filter((n): n is number => n !== null && (marcas[c.codigo] ?? []).includes(n)));
        const esquecidos =
          evento.avisoMarcacao && emAndamento ? new Set(numerosEsquecidos(c.grade, sorteios, marcados)) : new Set<number>();
        return (
          <CartelaDigital
            key={c.codigo}
            codigo={c.codigo}
            grade={c.grade}
            formato={formato}
            marcados={marcados}
            esquecidos={esquecidos}
            onToggle={(n) => alternar(c.codigo, n)}
          />
        );
      })}
    </main>
  );
}

function CartelaDigital({
  codigo,
  grade,
  formato: entrada,
  marcados,
  esquecidos,
  onToggle,
}: {
  codigo: string;
  grade: Grade;
  formato: DadosParticipante["evento"]["formato"];
  marcados: Set<number>;
  esquecidos: Set<number>;
  onToggle: (n: number) => void;
}) {
  const formato = comoFormato(entrada);
  const cinco = formato.layout === "75";
  const colunas = grade[0]?.length ?? 5;

  return (
    <section className={`${cx.painel} p-3`} aria-label={`Cartela ${codigo}`}>
      <div className="mb-2 flex items-center justify-between px-1">
        <span className="numeros text-sm font-semibold text-apagado">Cartela {codigo}</span>
        <span className="text-sm text-apagado">{marcados.size} marcados</span>
      </div>
      <div className="numeros grid gap-1.5" style={{ gridTemplateColumns: `repeat(${colunas}, minmax(0, 1fr))` }}>
        {cinco &&
          LETRAS_BINGO.map((l) => (
            <span
              key={l}
              className="text-center text-lg font-extrabold"
              style={{ color: HEX_LETRA[l.toLowerCase() as Letra] }}
            >
              {l}
            </span>
          ))}
        {grade.map((linha, r) =>
          linha.map((n, c) => {
            if (n === null) {
              const livre = cinco && formato.centroLivre && r === 2 && c === 2;
              return (
                <span
                  key={`${r}-${c}`}
                  className={`flex aspect-square items-center justify-center rounded-full text-[10px] font-bold ${
                    livre ? "bg-tinta text-white" : "bg-nevoa/60"
                  }`}
                >
                  {livre ? "LIVRE" : ""}
                </span>
              );
            }
            const marcado = marcados.has(n);
            const esquecido = esquecidos.has(n);
            const cor = HEX_LETRA[letraDaCor(formato, n)];
            return (
              <button
                key={`${r}-${c}`}
                type="button"
                onClick={() => onToggle(n)}
                aria-pressed={marcado}
                aria-label={`${n}${marcado ? ", marcado" : ""}${esquecido ? ", saiu e não foi marcado" : ""}`}
                className={`relative flex aspect-square items-center justify-center rounded-full font-bold transition-transform active:scale-90 ${
                  cinco ? "text-xl" : "text-sm"
                } ${marcado ? "text-white" : "bg-nevoa text-tinta"} ${
                  esquecido ? "animate-pulse ring-[3px] ring-letra-g ring-offset-2" : ""
                }`}
                style={marcado ? { backgroundColor: cor } : undefined}
              >
                {n}
              </button>
            );
          }),
        )}
      </div>
      {esquecidos.size > 0 && (
        <p className="mt-3 rounded-campo bg-letra-g/12 px-3 py-2 text-sm font-semibold text-[#a86a00]">
          Você esqueceu de marcar: {[...esquecidos].join(", ")}
        </p>
      )}
    </section>
  );
}
