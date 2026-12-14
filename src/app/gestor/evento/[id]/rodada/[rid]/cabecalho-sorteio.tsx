import Link from "next/link";
import { IconePadrao } from "@/components/icone-padrao";
import { cx } from "@/components/ui";
import { rotuloPadroes, type Formato, type Padrao } from "@/lib/engine";
import { ROTULO_DORMIDO, ROTULO_STATUS_RODADA } from "@/lib/rotulos";
import { PainelSorteio } from "./painel-sorteio";

/** Cabeçalho + painel (sem acesso a dados). */
export function CabecalhoESorteio(p: {
  evento: { id: string; nome: string; formato: Formato; tv_token: string };
  ordem: number;
  padroes: Padrao[];
  status: keyof typeof ROTULO_STATUS_RODADA;
  qtdPremios: number;
  modoDormido: keyof typeof ROTULO_DORMIDO;
  proximo: { posicao: number; descricao: string | null } | null;
  roundId: string;
  sorteios: number[];
}) {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <Link href={`/gestor/evento/${p.evento.id}`} className={cx.voltar}>
          Voltar para {p.evento.nome}
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-4">
          <IconePadrao formato={p.evento.formato} padroes={p.padroes} />
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">
              Rodada {p.ordem}: {rotuloPadroes(p.padroes)}
            </h1>
            <p className="text-sm text-apagado">
              {ROTULO_STATUS_RODADA[p.status]}
              <span className="ml-3">{ROTULO_DORMIDO[p.modoDormido]}</span>
            </p>
          </div>
        </div>
        {p.status === "em_andamento" && (
          <p className="mt-4 rounded-campo bg-letra-n/10 px-4 py-3 font-semibold text-letra-n">
            {p.proximo
              ? `Valendo o ${p.proximo.posicao}º de ${p.qtdPremios} ${p.qtdPremios === 1 ? "prêmio" : "prêmios"}${
                  p.proximo.descricao ? `: ${p.proximo.descricao}` : ""
                }`
              : "Todos os prêmios já foram entregues."}
          </p>
        )}
      </div>

      <PainelSorteio
        roundId={p.roundId}
        tvToken={p.evento.tv_token}
        formato={p.evento.formato}
        emAndamento={p.status === "em_andamento"}
        sorteiosIniciais={p.sorteios}
      />
    </div>
  );
}
