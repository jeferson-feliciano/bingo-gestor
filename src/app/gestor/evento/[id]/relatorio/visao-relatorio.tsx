import { Bola } from "@/components/bola";
import { cx } from "@/components/ui";
import type { FormatoEntrada } from "@/lib/engine";
import { formatarData } from "@/lib/rotulos";
import type { DadosRelatorio } from "@/lib/relatorio";
import { BotaoImprimir } from "./botao-imprimir";

export function VisaoRelatorio({
  dados,
  eventId,
  formato,
}: {
  dados: DadosRelatorio;
  eventId: string;
  formato: FormatoEntrada;
}) {
  const totalPremios = dados.rodadas.reduce((s, r) => s + r.premios.length, 0);
  const entregues = dados.rodadas.reduce((s, r) => s + r.premios.filter((p) => p.ganhador).length, 0);
  const gerado = new Date(dados.geradoEm).toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
  });

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-apagado">Relatório do evento</p>
          <h1 className={cx.titulo}>{dados.evento.nome}</h1>
          <p className="mt-1 text-apagado">
            {[dados.evento.data && formatarData(dados.evento.data), dados.evento.formato].filter(Boolean).join(", ")}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          <a href={`/gestor/evento/${eventId}/relatorio/planilha`} className={cx.botaoSecundario}>
            Baixar planilha
          </a>
          <BotaoImprimir />
        </div>
      </header>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Rodadas", dados.rodadas.length],
          ["Prêmios entregues", `${entregues} de ${totalPremios}`],
          ["Cartelas", dados.totalCartelas],
          ["Participantes", dados.totalParticipantes],
        ].map(([rotulo, valor]) => (
          <div key={rotulo} className={`${cx.painel} p-4`}>
            <dt className="text-sm text-apagado">{rotulo}</dt>
            <dd className="numeros mt-1 text-2xl font-extrabold">{valor}</dd>
          </div>
        ))}
      </dl>

      {dados.rodadas.length === 0 && <p className={`${cx.painel} p-6 text-apagado`}>Nenhuma rodada neste evento.</p>}

      {dados.rodadas.map((r) => (
        <section key={r.ordem} className={`${cx.painel} break-inside-avoid p-5 sm:p-6`}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xl font-extrabold tracking-tight">
              Rodada {r.ordem}: {r.tipoJogo}
            </h2>
            <p className="text-sm text-apagado">
              {r.status}
              {r.inicio && `, início às ${r.inicio}`}
              {r.fim && `, fim às ${r.fim}`}
            </p>
          </div>

          {/* Celular: um bloco por prêmio, sem tabela larga. */}
          <ul className="mt-4 flex flex-col divide-y divide-traco/70 sm:hidden print:hidden">
            {r.premios.map((p) => (
              <li key={p.posicao} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                <span className="numeros w-8 shrink-0 font-bold">{p.posicao}º</span>
                <div className="min-w-0 flex-1 text-sm">
                  {p.descricao && <p className="wrap-anywhere text-apagado">{p.descricao}</p>}
                  <p className="wrap-anywhere text-base font-semibold">
                    {p.ganhador ?? <span className="font-normal text-apagado">Sem ganhador</span>}
                  </p>
                  {p.ganhador && (
                    <p className="text-apagado">
                      {[
                        p.codigo && `cartela ${p.codigo}`,
                        p.serial && `série ${p.serial}`,
                        p.padrao?.toLowerCase(),
                        p.horario && `às ${p.horario}`,
                      ]
                        .filter(Boolean)
                        .join(", ")}
                    </p>
                  )}
                  {p.observacoes.map((o) => (
                    <p key={o} className="mt-0.5 text-xs text-apagado">
                      {o}
                    </p>
                  ))}
                </div>
                {p.numero && (
                  <span className="flex shrink-0 flex-col items-center gap-0.5">
                    <Bola formato={formato} numero={p.numero} tamanho={30} />
                    <span className="text-[11px] text-apagado">{p.ordemNumero}º</span>
                  </span>
                )}
              </li>
            ))}
          </ul>

          <div className="mt-4 hidden overflow-x-auto sm:block print:block">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="text-apagado">
                <tr className="border-b-[1.5px] border-traco">
                  <th className="py-2 pr-3 font-semibold">Prêmio</th>
                  <th className="py-2 pr-3 font-semibold">Ganhador</th>
                  <th className="py-2 pr-3 font-semibold">Cartela</th>
                  <th className="py-2 pr-3 font-semibold">Fechou com</th>
                  <th className="py-2 pr-3 font-semibold">Número</th>
                  <th className="py-2 font-semibold">Horário</th>
                </tr>
              </thead>
              <tbody>
                {r.premios.map((p) => (
                  <tr key={p.posicao} className="border-b border-traco/70 align-top last:border-0">
                    <td className="py-2.5 pr-3">
                      <span className="numeros font-bold">{p.posicao}º</span>
                      {p.descricao && <span className="ml-2">{p.descricao}</span>}
                    </td>
                    <td className="py-2.5 pr-3 font-semibold">
                      {p.ganhador ?? <span className="font-normal text-apagado">Sem ganhador</span>}
                      {p.observacoes.map((o) => (
                        <p key={o} className="mt-0.5 text-xs font-normal text-apagado">
                          {o}
                        </p>
                      ))}
                    </td>
                    <td className="numeros py-2.5 pr-3">
                      {p.codigo ?? "—"}
                      {p.serial && <span className="block text-xs text-apagado">série {p.serial}</span>}
                    </td>
                    <td className="py-2.5 pr-3">{p.padrao ?? "—"}</td>
                    <td className="py-2.5 pr-3">
                      {p.numero ? (
                        <span className="inline-flex items-center gap-2">
                          <Bola formato={formato} numero={p.numero} tamanho={28} />
                          <span className="text-xs text-apagado">{p.ordemNumero}º sorteado</span>
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="numeros py-2.5">{p.horario ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-5">
            <p className="mb-2 text-sm font-semibold">
              {r.sorteios.length} {r.sorteios.length === 1 ? "número sorteado" : "números sorteados"}, na ordem
            </p>
            {r.sorteios.length > 0 ? (
              <ol className="flex flex-wrap gap-1">
                {r.sorteios.map((n) => (
                  <li key={n}>
                    <Bola formato={formato} numero={n} tamanho={30} />
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-apagado">Nenhum.</p>
            )}
          </div>
        </section>
      ))}

      <p className="text-xs text-apagado">Gerado em {gerado}.</p>
    </div>
  );
}
