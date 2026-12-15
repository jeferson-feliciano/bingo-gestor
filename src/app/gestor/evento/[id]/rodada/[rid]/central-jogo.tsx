"use client";

import { useEffect, useState, useTransition } from "react";
import { Bola } from "@/components/bola";
import { GradeConferida } from "@/components/grade-conferida";
import { Modal } from "@/components/modal";
import { cx } from "@/components/ui";
import type { Formato } from "@/lib/engine";
import type {
  AlertaPainel,
  CartelaConferida,
  MetaCartela,
  PainelJogo,
  ResultadoAcaoJogo,
} from "@/lib/painel-jogo";
import { confirmarGanhador, conferirCartela, desfazerPremiacao, resolverEmpate } from "../../../../jogo-actions";

interface Props {
  roundId: string;
  formato: Formato;
  painel: PainelJogo;
  onPainel: (p: PainelJogo) => void;
}

type Empate = { numero: number; cartelas: (MetaCartela & { rotulo: string })[] };
type Aviso = { tipo: "ok" | "erro"; texto: string } | null;

function rotuloCartela(c: MetaCartela) {
  return `cartela ${c.codigo}${c.serial ? `, série ${c.serial}` : ""}`;
}

/** Hook com o estado compartilhado de confirmação/empate e o tratamento das respostas. */
function useAcoesJogo(roundId: string, onPainel: (p: PainelJogo) => void) {
  const [pendente, iniciar] = useTransition();
  const [aviso, setAviso] = useState<Aviso>(null);
  const [empate, setEmpate] = useState<Empate | null>(null);

  const tratar = (r: ResultadoAcaoJogo): boolean => {
    if ("painel" in r && r.painel) onPainel(r.painel);
    if (r.ok) {
      setAviso({ tipo: "ok", texto: r.mensagem });
      setEmpate(null);
      return true;
    }
    if ("empate" in r) {
      setEmpate(r.empate);
      return false;
    }
    setAviso({ tipo: "erro", texto: r.erro });
    return false;
  };

  const confirmar = (cartelaId: string, validarDormido = false, origem: "alerta" | "gestor" = "alerta") =>
    new Promise<boolean>((resolve) =>
      iniciar(async () => {
        try {
          resolve(tratar(await confirmarGanhador(roundId, cartelaId, { validarDormido, origem })));
        } catch {
          setAviso({ tipo: "erro", texto: "Sem conexão com o servidor. Tente de novo." });
          resolve(false);
        }
      }),
    );

  return { pendente, iniciar, aviso, setAviso, empate, setEmpate, tratar, confirmar };
}

export function CentralJogo({ roundId, formato, painel, onPainel }: Props) {
  const acoes = useAcoesJogo(roundId, onPainel);
  const [aConferir, setAConferir] = useState<{ alerta: AlertaPainel; dormido: boolean } | null>(null);
  const emAndamento = painel.status === "em_andamento";

  // Bingos que fecharam com o mesmo número formam um empate.
  const bingos = painel.alertas.filter((a) => a.tipo === "bingo_detectado");
  const dormidos = painel.alertas.filter((a) => a.tipo === "bingo_dormido");
  const grupos = new Map<number, AlertaPainel[]>();
  bingos.forEach((a) => grupos.set(a.fechadoNoSorteio, [...(grupos.get(a.fechadoNoSorteio) ?? []), a]));

  return (
    <div className="flex flex-col gap-3">
      {acoes.aviso && (
        <div
          className={`flex items-start justify-between gap-3 ${acoes.aviso.tipo === "ok" ? cx.sucesso : cx.erro}`}
          role="status"
        >
          <span className="text-base">{acoes.aviso.texto}</span>
          <button type="button" onClick={() => acoes.setAviso(null)} aria-label="Fechar aviso" className="text-lg leading-none">
            ×
          </button>
        </div>
      )}

      {[...grupos.values()].map((grupo) =>
        grupo.length > 1 ? (
          <div key={`e-${grupo[0].fechadoNoSorteio}`} className="rounded-painel border-[1.5px] border-letra-o bg-letra-o/8 p-4">
            <p className="text-lg font-extrabold text-letra-o">Empate! {grupo.length} cartelas fecharam com o {grupo[0].numero}</p>
            <ul className="mt-2 flex flex-col gap-1 text-sm">
              {grupo.map((a) => (
                <li key={a.cartelaId}>
                  <span className="font-semibold">{a.nome}</span>
                  <span className="ml-2 text-apagado">
                    {rotuloCartela(a)}, {a.rotulo}
                  </span>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() =>
                acoes.setEmpate({ numero: grupo[0].numero, cartelas: grupo.map((a) => ({ ...a })) })
              }
              className="mt-3 min-h-12 w-full rounded-campo bg-letra-o px-5 font-bold text-white sm:w-auto"
            >
              Resolver desempate
            </button>
          </div>
        ) : (
          <div key={grupo[0].cartelaId} className="rounded-painel border-[1.5px] border-letra-n bg-letra-n/8 p-4">
            <p className="text-lg font-extrabold text-letra-n">
              Bingo! {grupo[0].nome}
              {grupo[0].pedidoPeloCelular && (
                <span className="ml-2 rounded-full bg-letra-n px-2.5 py-0.5 align-middle text-xs font-bold text-white">
                  pediu pelo celular
                </span>
              )}
            </p>
            <p className="text-sm text-apagado">
              {rotuloCartela(grupo[0])}. Fechou {grupo[0].rotulo.toLowerCase()} com o {grupo[0].numero}.
            </p>
            <button
              type="button"
              onClick={() => setAConferir({ alerta: grupo[0], dormido: false })}
              className={`${cx.botaoVivo} mt-3 w-full sm:w-auto`}
            >
              Conferir e confirmar
            </button>
          </div>
        ),
      )}

      {dormidos.map((a) => (
        <div key={`d-${a.cartelaId}`} className="rounded-painel border-[1.5px] border-letra-g bg-letra-g/10 p-4">
          <p className="font-extrabold text-[#a86a00]">Bingo não pedido: {a.nome}</p>
          <p className="text-sm text-apagado">
            {rotuloCartela(a)} fechou {a.rotulo.toLowerCase()} com o {a.numero} e saiu outro número depois. Pela regra, perdeu.
            Você pode avisar o salão ou validar mesmo assim.
          </p>
          <button
            type="button"
            onClick={() => setAConferir({ alerta: a, dormido: true })}
            className={`${cx.botaoSecundario} mt-3 w-full sm:w-auto`}
          >
            Conferir cartela
          </button>
        </div>
      ))}

      {emAndamento && !painel.alertas.length && !acoes.aviso && (
        <p className="rounded-campo bg-nevoa px-4 py-3 text-sm text-apagado">
          Quando uma cartela fechar, ela aparece aqui na hora, mesmo que a pessoa não tenha percebido.
        </p>
      )}

      {aConferir && (
        <ModalConfirmar
          roundId={roundId}
          formato={formato}
          alerta={aConferir.alerta}
          dormido={aConferir.dormido}
          sorteios={painel.sorteios}
          proximaPosicao={painel.proximaPosicao}
          pendente={acoes.pendente}
          onFechar={() => setAConferir(null)}
          onConfirmar={async () => {
            const ok = await acoes.confirmar(aConferir.alerta.cartelaId, aConferir.dormido);
            setAConferir(null);
            return ok;
          }}
        />
      )}

      {acoes.empate && (
        <ModalEmpate
          empate={acoes.empate}
          maximo={formato.maximo}
          proximaPosicao={painel.proximaPosicao}
          onFechar={() => acoes.setEmpate(null)}
          onResolver={(pedras) =>
            new Promise<string[] | null>((resolve) =>
              acoes.iniciar(async () => {
                const r = await resolverEmpate(
                  roundId,
                  acoes.empate!.cartelas.map((c) => c.cartelaId),
                  pedras,
                );
                if (!r.ok && "repetirPedras" in r) {
                  resolve(r.repetirPedras);
                  return;
                }
                acoes.tratar(r);
                if (r.ok) acoes.setEmpate(null);
                resolve(null);
              }),
            )
          }
        />
      )}
    </div>
  );
}

function ModalConfirmar({
  roundId,
  formato,
  alerta,
  dormido,
  sorteios,
  proximaPosicao,
  pendente,
  onFechar,
  onConfirmar,
}: {
  roundId: string;
  formato: Formato;
  alerta: MetaCartela & { rotulo: string; numero?: number };
  dormido: boolean;
  sorteios: number[];
  proximaPosicao: number | null;
  pendente: boolean;
  onFechar: () => void;
  onConfirmar: () => Promise<boolean>;
}) {
  const [cartela, setCartela] = useState<CartelaConferida | null>(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    let ativo = true;
    conferirCartela(roundId, alerta.codigo)
      .then((r) => ativo && setCartela(r.find((c) => c.cartelaId === alerta.cartelaId) ?? null))
      .catch(() => {})
      .finally(() => ativo && setCarregando(false));
    return () => {
      ativo = false;
    };
  }, [roundId, alerta.codigo, alerta.cartelaId]);

  return (
    <Modal titulo="Conferir cartela">
      <p className="text-sm text-apagado">{rotuloCartela(alerta)}</p>
      <p className="text-2xl font-extrabold tracking-tight">{alerta.nome}</p>
      <p className="mt-1 font-semibold text-letra-n">
        {alerta.rotulo}
        {alerta.numero ? `, fechou com o ${alerta.numero}` : ""}
      </p>
      <div className="mt-4">
        {cartela ? (
          <GradeConferida
            formato={formato}
            grade={cartela.grade}
            sorteados={new Set(sorteios)}
            destaque={cartela.instancia?.posicoes ?? []}
          />
        ) : (
          <p className="py-8 text-center text-apagado">{carregando ? "Carregando cartela…" : "Cartela não encontrada."}</p>
        )}
      </div>
      <p className="mt-3 text-sm text-apagado">
        Peça a cartela de papel e confira os números contornados. Eles já saíram no sorteio.
      </p>
      {dormido && (
        <p className="mt-3 rounded-campo bg-letra-g/12 px-3 py-2 text-sm font-medium text-[#a86a00]">
          Este bingo não foi pedido a tempo. Confirmar agora é uma exceção e fica registrado.
        </p>
      )}
      <div className="mt-5 grid grid-cols-2 gap-3">
        <button type="button" onClick={onFechar} className={cx.botaoSecundario}>
          Voltar
        </button>
        <button
          type="button"
          onClick={onConfirmar}
          disabled={pendente || !cartela || proximaPosicao === null}
          className={dormido ? "min-h-12 rounded-campo bg-[#a86a00] px-4 font-semibold text-white disabled:opacity-45" : cx.botaoVivo}
        >
          {pendente ? "Confirmando…" : dormido ? "Validar mesmo assim" : `Confirmar ${proximaPosicao ?? ""}º prêmio`}
        </button>
      </div>
    </Modal>
  );
}

function ModalEmpate({
  empate,
  maximo,
  proximaPosicao,
  onFechar,
  onResolver,
}: {
  empate: Empate;
  maximo: number;
  proximaPosicao: number | null;
  onFechar: () => void;
  onResolver: (pedras: Record<string, number>) => Promise<string[] | null>;
}) {
  const [pedras, setPedras] = useState<Record<string, string>>({});
  const [repetir, setRepetir] = useState<string[]>([]);
  const [enviando, setEnviando] = useState(false);
  const completo = empate.cartelas.every((c) => {
    const n = Number(pedras[c.cartelaId]);
    return Number.isInteger(n) && n >= 1 && n <= maximo;
  });

  async function resolver() {
    setEnviando(true);
    const r = await onResolver(Object.fromEntries(empate.cartelas.map((c) => [c.cartelaId, Number(pedras[c.cartelaId])])));
    setEnviando(false);
    if (r) {
      setRepetir(r);
      setPedras((p) => Object.fromEntries(Object.entries(p).filter(([id]) => !r.includes(id))));
    }
  }

  return (
    <Modal titulo="Desempate">
      <p className="text-2xl font-extrabold tracking-tight">Desempate pela pedra</p>
      <p className="mt-1 text-apagado">
        {empate.cartelas.length} cartelas fecharam com o {empate.numero}
        {proximaPosicao ? `, disputando o ${proximaPosicao}º prêmio` : ""}. Cada pessoa tira uma pedra do globo; a
        maior vence. Devolva as pedras ao globo depois.
      </p>
      {repetir.length > 0 && (
        <p className={`${cx.erro} mt-3`}>Pedras iguais. Quem empatou na pedra tira outra.</p>
      )}
      <ul className="mt-4 flex flex-col gap-3">
        {empate.cartelas.map((c) => (
          <li key={c.cartelaId} className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="wrap-anywhere font-bold">{c.nome}</p>
              <p className="wrap-anywhere text-sm text-apagado">
                {rotuloCartela(c)}, {c.rotulo}
              </p>
            </div>
            <input
              inputMode="numeric"
              maxLength={2}
              value={pedras[c.cartelaId] ?? ""}
              onChange={(e) => setPedras((p) => ({ ...p, [c.cartelaId]: e.target.value.replace(/\D/g, "") }))}
              placeholder="Pedra"
              aria-label={`Pedra de ${c.nome}`}
              className={`numeros min-h-12 w-24 rounded-campo border-[1.5px] bg-papel text-center text-xl font-bold focus:outline-none ${
                repetir.includes(c.cartelaId) ? "border-letra-i" : "border-traco focus:border-letra-o"
              }`}
            />
          </li>
        ))}
      </ul>
      <div className="mt-6 grid grid-cols-2 gap-3">
        <button type="button" onClick={onFechar} className={cx.botaoSecundario}>
          Voltar
        </button>
        <button
          type="button"
          onClick={resolver}
          disabled={!completo || enviando}
          className="min-h-12 rounded-campo bg-letra-o font-bold text-white disabled:opacity-40"
        >
          {enviando ? "Registrando…" : "Definir vencedor"}
        </button>
      </div>
    </Modal>
  );
}

/** Lista de prêmios da rodada, com quem já ganhou e a opção de desfazer a última premiação. */
export function PremiosRodada({ roundId, painel, formato, onPainel }: Props) {
  const acoes = useAcoesJogo(roundId, onPainel);
  const [confirmando, setConfirmando] = useState(false);
  const lote = painel.premios.filter((p) => p.desfazivel && p.ganhador);

  const desfazer = () =>
    acoes.iniciar(async () => {
      try {
        acoes.tratar(await desfazerPremiacao(roundId));
      } catch {
        acoes.setAviso({ tipo: "erro", texto: "Sem conexão com o servidor. Tente de novo." });
      }
      setConfirmando(false);
    });

  return (
    <div className="flex flex-col gap-3">
      {acoes.aviso && <p className={acoes.aviso.tipo === "ok" ? cx.sucesso : cx.erro}>{acoes.aviso.texto}</p>}
      <ol className="flex flex-col gap-2">
        {painel.premios.map((p) => {
          const vez = p.posicao === painel.proximaPosicao && painel.status === "em_andamento";
          return (
            <li
              key={p.posicao}
              className={`flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-campo px-3 py-2.5 ${
                p.ganhador ? "bg-letra-n/8" : vez ? "bg-nevoa ring-1 ring-tinta/20" : "bg-nevoa/60"
              }`}
            >
              <span className="numeros w-9 shrink-0 text-lg font-extrabold text-apagado">{p.posicao}º</span>
              <div className="min-w-0 flex-1 basis-40">
                <p className="wrap-anywhere font-semibold">{p.descricao ?? `${p.posicao}º prêmio`}</p>
                {p.ganhador ? (
                  <p className="wrap-anywhere text-sm text-letra-n">
                    {p.ganhador.nome}, {p.ganhador.rotulo.toLowerCase()}
                    {p.ganhador.numero ? ` com o ${p.ganhador.numero}` : ""}
                  </p>
                ) : (
                  <p className="text-sm text-apagado">{vez ? "Valendo agora" : "Aguardando"}</p>
                )}
              </div>
              {(p.ganhador?.numero || (p.desfazivel && p.ganhador && p.posicao === lote[0]?.posicao)) && (
                <div className="ml-auto flex shrink-0 items-center gap-1">
                  {p.ganhador?.numero && <Bola formato={formato} numero={p.ganhador.numero} tamanho={34} />}
                  {p.desfazivel && p.ganhador && p.posicao === lote[0]?.posicao && (
                    <button
                      type="button"
                      onClick={() => setConfirmando(true)}
                      className="min-h-10 shrink-0 rounded-campo px-2.5 text-sm font-semibold text-letra-i hover:bg-letra-i/10"
                    >
                      Desfazer
                    </button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>

      {confirmando && lote.length > 0 && (
        <Modal titulo="Desfazer premiação">
          <p className="text-2xl font-extrabold tracking-tight">Desfazer a premiação?</p>
          <ul className="mt-3 flex flex-col gap-1">
            {lote.map((p) => (
              <li key={p.posicao}>
                <span className="font-bold">{p.posicao}º prêmio</span>
                {p.descricao && <span className="text-apagado"> ({p.descricao})</span>}
                <span>: {p.ganhador!.nome}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-apagado">
            {lote.length > 1 ? "Os prêmios voltam" : "O prêmio volta"} a valer e a cartela volta ao jogo
            {lote.length > 1 ? ". O desempate também é desfeito." : "."}
            {painel.status === "encerrada" ? " A rodada será reaberta se tiver encerrado com este prêmio." : ""} A
            correção fica registrada no histórico.
          </p>
          <div className="mt-6 grid grid-cols-2 gap-3">
            <button type="button" onClick={() => setConfirmando(false)} className={cx.botaoSecundario}>
              Manter
            </button>
            <button
              type="button"
              onClick={desfazer}
              disabled={acoes.pendente}
              className="min-h-12 rounded-campo bg-letra-i font-bold text-white disabled:opacity-40"
            >
              {acoes.pendente ? "Desfazendo…" : "Desfazer"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

/** Abas "Perto de ganhar" e "Conferir cartela". */
export function AbasJogo({ roundId, formato, painel, onPainel }: Props) {
  const [aba, setAba] = useState<"ranking" | "conferir">("ranking");
  const [termo, setTermo] = useState("");
  const [resultados, setResultados] = useState<CartelaConferida[] | null>(null);
  const [buscando, iniciarBusca] = useTransition();
  const acoes = useAcoesJogo(roundId, onPainel);
  const [aConfirmar, setAConfirmar] = useState<CartelaConferida | null>(null);
  const sorteados = new Set(painel.sorteios);

  const buscar = (e: React.FormEvent) => {
    e.preventDefault();
    iniciarBusca(async () => setResultados(await conferirCartela(roundId, termo)));
  };

  const aba_ = (id: typeof aba, texto: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={aba === id}
      onClick={() => setAba(id)}
      className={`min-h-11 flex-1 rounded-campo text-sm font-semibold transition-colors ${
        aba === id ? "bg-papel text-tinta shadow-[0_0_0_1.5px_var(--color-traco)]" : "text-apagado"
      }`}
    >
      {texto}
    </button>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-1 rounded-campo bg-nevoa p-1" role="tablist">
        {aba_("ranking", "Perto de ganhar")}
        {aba_("conferir", "Conferir cartela")}
      </div>

      {acoes.aviso && <p className={acoes.aviso.tipo === "ok" ? cx.sucesso : cx.erro}>{acoes.aviso.texto}</p>}

      {aba === "ranking" ? (
        painel.totalCartelas === 0 ? (
          <p className="text-sm text-apagado">Nenhuma cartela cadastrada neste evento.</p>
        ) : (
          <ol className="flex flex-col divide-y-[1.5px] divide-traco">
            {painel.ranking.slice(0, 12).map((l) => (
              <li key={l.cartelaId} className="flex items-center gap-3 py-2.5">
                <span
                  className={`numeros flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-extrabold ${
                    l.faltam === 0
                      ? "bg-letra-n text-white"
                      : l.faltam === 1
                        ? "bg-letra-g text-white"
                        : "bg-nevoa text-apagado"
                  }`}
                  title="Quantos números faltam"
                >
                  {l.faltam === 0 ? "✓" : l.faltam}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="wrap-anywhere font-semibold">
                    {l.nome}
                    {l.jaGanhou && <span className="ml-2 text-xs font-semibold text-letra-n">já ganhou</span>}
                  </p>
                  <p className="wrap-anywhere text-sm text-apagado">
                    {rotuloCartela(l)}, {l.rotulo.toLowerCase()}
                    {l.faltam > 0 && l.faltam <= 3 && `: falta ${l.numerosFaltantes.join(", ")}`}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        )
      ) : (
        <div className="flex flex-col gap-4">
          <form onSubmit={buscar} className="flex gap-2">
            <input
              value={termo}
              onChange={(e) => setTermo(e.target.value)}
              placeholder="Nome, código ou série"
              className={cx.campo}
              type="search"
            />
            <button disabled={buscando || !termo.trim()} className={cx.botao}>
              {buscando ? "…" : "Buscar"}
            </button>
          </form>
          {resultados?.length === 0 && <p className="text-sm text-apagado">Nenhuma cartela encontrada.</p>}
          {resultados?.map((c) => (
            <div key={c.cartelaId} className="rounded-campo border-[1.5px] border-traco p-3">
              <div className="mb-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="wrap-anywhere font-bold">{c.nome}</p>
                  <p className="wrap-anywhere text-sm text-apagado">{rotuloCartela(c)}</p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
                    c.status === "bingo"
                      ? "bg-letra-n text-white"
                      : c.status === "dormido"
                        ? "bg-letra-g text-white"
                        : "bg-nevoa text-apagado"
                  }`}
                >
                  {c.status === "bingo"
                    ? "Bingo válido"
                    : c.status === "dormido"
                      ? "Bingo dormido"
                      : c.status === "nao_completo"
                        ? `Falta${c.faltam === 1 ? "" : "m"} ${c.faltam}`
                        : c.mensagem}
                </span>
              </div>
              <GradeConferida formato={formato} grade={c.grade} sorteados={sorteados} destaque={c.instancia?.posicoes ?? []} />
              {(c.status === "bingo" || c.status === "dormido") && painel.status === "em_andamento" && (
                <button
                  type="button"
                  onClick={() => setAConfirmar(c)}
                  className={`${c.status === "bingo" ? cx.botaoVivo : cx.botaoSecundario} mt-3 w-full`}
                >
                  {c.status === "bingo" ? "Confirmar ganhador" : "Validar mesmo assim"}
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {aConfirmar && (
        <ModalConfirmar
          roundId={roundId}
          formato={formato}
          alerta={{ ...aConfirmar, rotulo: aConfirmar.instancia?.rotulo ?? "" }}
          dormido={aConfirmar.status === "dormido"}
          sorteios={painel.sorteios}
          proximaPosicao={painel.proximaPosicao}
          pendente={acoes.pendente}
          onFechar={() => setAConfirmar(null)}
          onConfirmar={async () => {
            const ok = await acoes.confirmar(aConfirmar.cartelaId, aConfirmar.status === "dormido", "gestor");
            setAConfirmar(null);
            if (ok) setResultados(null);
            return ok;
          }}
        />
      )}
      {acoes.empate && (
        <ModalEmpate
          empate={acoes.empate}
          maximo={formato.maximo}
          proximaPosicao={painel.proximaPosicao}
          onFechar={() => acoes.setEmpate(null)}
          onResolver={(pedras) =>
            new Promise<string[] | null>((resolve) =>
              acoes.iniciar(async () => {
                const r = await resolverEmpate(
                  roundId,
                  acoes.empate!.cartelas.map((c) => c.cartelaId),
                  pedras,
                );
                if (!r.ok && "repetirPedras" in r) {
                  resolve(r.repetirPedras);
                  return;
                }
                acoes.tratar(r);
                if (r.ok) acoes.setEmpate(null);
                resolve(null);
              }),
            )
          }
        />
      )}
    </div>
  );
}
