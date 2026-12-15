import Link from "next/link";
import { IconePadrao } from "@/components/icone-padrao";
import { cx } from "@/components/ui";
import { nomeFormato, rotuloPadroes, type Formato, type Padrao } from "@/lib/engine";
import { formatarData, ROTULO_DORMIDO, ROTULO_EMPATE, ROTULO_STATUS_RODADA } from "@/lib/rotulos";
import { ExcluirEvento } from "../../excluir-evento";
import { FormEvento } from "../form-evento";
import { AcoesRodada } from "./acoes-rodada";
import { FormRodada } from "./form-rodada";
import { LinkTV } from "./link-tv";

export interface DadosEvento {
  id: string;
  nome: string;
  data: string | null;
  formato: Formato;
  formato_travado: boolean;
  cartela_digital: boolean;
  aviso_marcacao: boolean;
  tv_token: string;
}

export interface DadosRodada {
  id: string;
  ordem: number;
  padroes: Padrao[];
  status: "rascunho" | "em_andamento" | "encerrada";
  qtd_premios: number;
  repetir_ganhador: boolean;
  modo_dormido: keyof typeof ROTULO_DORMIDO;
  modo_empate: keyof typeof ROTULO_EMPATE;
  premios: { posicao: number; descricao: string | null }[];
}

const MARCADOR = {
  rascunho: "border-[1.5px] border-traco bg-papel text-apagado",
  em_andamento: "bg-letra-n text-white ring-4 ring-letra-n/20",
  encerrada: "bg-traco text-apagado",
} as const;

const SELO = {
  rascunho: "bg-nevoa text-apagado",
  em_andamento: "bg-letra-n/12 text-letra-n",
  encerrada: "bg-nevoa text-apagado/80",
} as const;

/** Página do evento (sem acesso a dados), para reaproveitar e testar visualmente. */
export function VisaoEvento({
  evento,
  rodadas,
  qtdCartelas,
  admin,
}: {
  evento: DadosEvento;
  rodadas: DadosRodada[];
  qtdCartelas: number;
  admin: boolean;
}) {
  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className={cx.titulo}>{evento.nome}</h1>
          <div className="mt-2 flex flex-wrap gap-2 text-sm font-medium">
            <span className="rounded-full bg-papel px-3 py-1 ring-1 ring-traco">{nomeFormato(evento.formato)}</span>
            {evento.data && (
              <span className="rounded-full bg-papel px-3 py-1 ring-1 ring-traco">{formatarData(evento.data)}</span>
            )}
            <span className="rounded-full bg-papel px-3 py-1 ring-1 ring-traco">
              {qtdCartelas} {qtdCartelas === 1 ? "cartela" : "cartelas"}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/gestor/evento/${evento.id}/cartelas`} className={cx.botaoAzul}>
            Cartelas
          </Link>
          <Link href={`/gestor/evento/${evento.id}/relatorio`} className={cx.botaoSecundario}>
            Relatório
          </Link>
          <LinkTV tvToken={evento.tv_token} trocar={admin ? { eventId: evento.id } : undefined} />
        </div>
      </header>

      <section aria-labelledby="titulo-rodadas">
        <h2 id="titulo-rodadas" className="mb-4 text-xl font-extrabold tracking-tight">
          Rodadas
        </h2>
        {!rodadas.length ? (
          <div className={`${cx.painel} p-6 text-apagado`}>
            Nenhuma rodada ainda. {admin && "Monte a primeira logo abaixo."}
          </div>
        ) : (
          <ol className="relative flex flex-col gap-3">
            {/* linha do tempo */}
            <span className="absolute top-6 bottom-6 left-[21px] w-[1.5px] bg-traco" aria-hidden />
            {rodadas.map((r) => {
              const premios = r.premios.filter((p) => p.descricao).sort((a, b) => a.posicao - b.posicao);
              const regras = [
                `${r.qtd_premios} ${r.qtd_premios === 1 ? "prêmio" : "prêmios"}`,
                ROTULO_DORMIDO[r.modo_dormido],
                r.repetir_ganhador ? "Pode repetir ganhador" : null,
                r.qtd_premios > 1 ? ROTULO_EMPATE[r.modo_empate] : null,
              ].filter(Boolean) as string[];
              return (
                <li key={r.id} className="relative flex gap-4">
                  <span
                    className={`numeros relative z-[1] mt-4 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-lg font-extrabold ${MARCADOR[r.status]}`}
                  >
                    {r.ordem}
                  </span>
                  <div className={`${cx.painel} flex min-w-0 flex-1 flex-col gap-4 p-5 sm:flex-row sm:items-start`}>
                    <div className="flex min-w-0 flex-1 gap-4">
                      <span className="mt-1 hidden sm:block">
                        <IconePadrao formato={evento.formato} padroes={r.padroes} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-lg font-bold">{rotuloPadroes(r.padroes)}</span>
                          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${SELO[r.status]}`}>
                            {ROTULO_STATUS_RODADA[r.status]}
                          </span>
                        </div>
                        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-apagado">
                          {regras.map((t) => (
                            <li key={t}>{t}</li>
                          ))}
                        </ul>
                        {premios.length > 0 && (
                          <ol className="mt-3 flex flex-col gap-1 text-sm">
                            {premios.map((p) => (
                              <li key={p.posicao}>
                                <span className="numeros mr-2 font-bold text-apagado">{p.posicao}º</span>
                                {p.descricao}
                              </li>
                            ))}
                          </ol>
                        )}
                      </div>
                    </div>
                    {admin && <AcoesRodada eventId={evento.id} roundId={r.id} status={r.status} />}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      {admin && (
        <section className={`${cx.painel} p-5 sm:p-6`} aria-labelledby="titulo-nova">
          <h2 id="titulo-nova" className="mb-6 text-xl font-extrabold tracking-tight">
            Nova rodada
          </h2>
          <FormRodada eventId={evento.id} formato={evento.formato} />
        </section>
      )}

      {admin && (
        <details className={`${cx.painel} group p-5 sm:p-6`}>
          <summary className="flex cursor-pointer list-none items-center justify-between text-xl font-extrabold tracking-tight">
            Configurações do evento
            <span className="text-apagado transition-transform group-open:rotate-45" aria-hidden>
              +
            </span>
          </summary>
          <div className="mt-6">
            <FormEvento evento={evento} />
            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t-[1.5px] border-traco pt-6">
              <p className="text-sm text-apagado">Excluir apaga o evento e tudo o que há nele.</p>
              <ExcluirEvento eventId={evento.id} nome={evento.nome} variante="botao" />
            </div>
          </div>
        </details>
      )}
    </div>
  );
}
