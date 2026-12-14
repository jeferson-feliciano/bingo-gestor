"use server";

import { revalidatePath } from "next/cache";
import {
  aplicarDesempate,
  avaliarConfirmacao,
  instanciaPorId,
  MENSAGEM_STATUS,
  ordenarPorPedras,
  padraoPorInstancia,
  premiosRestantes,
  verificarCartela,
  type Fechamento,
  type RefInstancia,
} from "@/lib/engine";
import type { CartelaConferida, PainelJogo, ResultadoAcaoJogo } from "@/lib/painel-jogo";
import { encerradaPeloLote, loteMaisRecente } from "@/lib/premiacao";
import { exigirAdmin } from "@/lib/server/contexto";
import { carregarJogo, meta, montarPainel, rotuloInstancia, type Jogo } from "@/lib/server/jogo";
import { avisarMudanca } from "@/lib/server/tempo-real";

type Ctx = Awaited<ReturnType<typeof exigirAdmin>>;

export async function obterPainel(roundId: string): Promise<PainelJogo | null> {
  const { db } = await exigirAdmin();
  const jogo = await carregarJogo(db, roundId);
  return jogo ? montarPainel(jogo) : null;
}

/**
 * Grava as premiações (na ordem dos próximos prêmios livres) e as instâncias consumidas.
 * Encerra a rodada quando sai o último prêmio.
 */
async function premiar(
  ctx: Ctx,
  jogo: Jogo,
  premiacoes: (RefInstancia & { fechadoNoSorteio: number })[],
  consumidas: RefInstancia[],
  origem: "alerta" | "gestor",
  validadoExcecao: boolean,
  /** Mesmo horário em tudo o que esta confirmação grava (o "desfazer" usa isso). */
  agora: string,
): Promise<string | null> {
  const { db, organizationId, user } = ctx;
  const livres = jogo.premios.filter((p) => !p.winner_card_id).map((p) => p.posicao);

  for (let i = 0; i < premiacoes.length; i++) {
    const p = premiacoes[i];
    const { data, error } = await db
      .from("prizes")
      .update({
        winner_card_id: p.cartelaId,
        instancia: p.instanciaId,
        fechado_no_sorteio: p.fechadoNoSorteio,
        awarded_at: agora,
      })
      .eq("round_id", jogo.rodada.id)
      .eq("posicao", livres[i])
      .is("winner_card_id", null)
      .select("posicao");
    if (error || !data?.length) return "Outro aparelho registrou um ganhador ao mesmo tempo. Confira o painel.";
  }

  if (consumidas.length) {
    await db.from("consumed_instances").insert(
      consumidas.map((c) => ({
        organization_id: organizationId,
        round_id: jogo.rodada.id,
        card_id: c.cartelaId,
        instancia: c.instanciaId,
        created_at: agora,
      })),
    );
  }

  await db
    .from("claims")
    .update({ status: "confirmada" })
    .eq("round_id", jogo.rodada.id)
    .eq("status", "pendente")
    .in(
      "card_id",
      premiacoes.map((p) => p.cartelaId),
    );
  await db.from("claims").insert(
    premiacoes.map((p) => ({
      organization_id: organizationId,
      round_id: jogo.rodada.id,
      card_id: p.cartelaId,
      instancia: p.instanciaId,
      fechado_no_sorteio: p.fechadoNoSorteio,
      origem,
      status: "confirmada",
      validado_excecao: validadoExcecao,
      created_at: agora,
    })),
  );

  const totalPremiados = jogo.estado.premiacoes.length + premiacoes.length;
  if (totalPremiados >= jogo.rodada.qtdPremios) {
    await db
      .from("rounds")
      .update({ status: "encerrada", ended_at: agora })
      .eq("id", jogo.rodada.id)
      .eq("status", "em_andamento");
  }

  await db.from("audit_log").insert({
    organization_id: organizationId,
    actor: user.id,
    acao: validadoExcecao ? "premiar_dormido_validado" : "premiar",
    payload: { round_id: jogo.rodada.id, premiacoes, consumidas },
  });

  await avisarMudanca(jogo.evento.tvToken);
  revalidatePath(`/gestor/evento/${jogo.rodada.eventId}`);
  return null;
}

function nomeDe(jogo: Jogo, cartelaId: string) {
  return jogo.cartelas.find((c) => c.id === cartelaId)?.nome ?? "Cartela";
}

/** Confirma uma cartela como ganhadora do próximo prêmio (ou detecta empate). */
export async function confirmarGanhador(
  roundId: string,
  cartelaId: string,
  opcoes: { validarDormido?: boolean; origem?: "alerta" | "gestor" } = {},
): Promise<ResultadoAcaoJogo> {
  const ctx = await exigirAdmin();
  const jogo = await carregarJogo(ctx.db, roundId);
  if (!jogo) return { ok: false, erro: "Rodada não encontrada." };
  if (jogo.rodada.status !== "em_andamento") {
    return { ok: false, erro: "A rodada não está em andamento.", painel: montarPainel(jogo) };
  }

  const r = avaliarConfirmacao(jogo.estado, jogo.cartelas, cartelaId, {
    ignorarDormido: opcoes.validarDormido,
  });

  if (r.status === "anterior") {
    const primeira = r.anteriores[0];
    const c = jogo.cartelas.find((x) => x.id === primeira.cartelaId);
    return {
      ok: false,
      erro: `${c?.nome ?? "Outra cartela"} (cartela ${c?.codigo ?? "?"}) fechou antes e tem prioridade. Confirme essa primeiro.`,
      painel: montarPainel(jogo),
    };
  }
  if (r.status !== "ok") {
    return { ok: false, erro: MENSAGEM_STATUS[r.status], painel: montarPainel(jogo) };
  }

  if (r.grupo.length > 1) {
    return {
      ok: false,
      empate: {
        numero: jogo.estado.sorteios[r.grupo[0].fechadoNoSorteio],
        cartelas: r.grupo.map((g) => ({
          ...meta(jogo.cartelas.find((c) => c.id === g.cartelaId)!),
          rotulo: rotuloInstancia(jogo.formato, g.instanciaId),
        })),
      },
      painel: montarPainel(jogo),
    };
  }

  const erro = await premiar(
    ctx,
    jogo,
    r.grupo,
    [],
    opcoes.origem ?? "alerta",
    Boolean(opcoes.validarDormido),
    new Date().toISOString(),
  );
  const atualizado = (await carregarJogo(ctx.db, roundId))!;
  if (erro) return { ok: false, erro, painel: montarPainel(atualizado) };
  const posicao = jogo.estado.premiacoes.length + 1;
  return { ok: true, mensagem: `${nomeDe(jogo, cartelaId)} ganhou o ${posicao}º prêmio!`, painel: montarPainel(atualizado) };
}

/** Resolve um empate pela maior pedra tirada do globo. */
export async function resolverEmpate(
  roundId: string,
  cartelaIds: string[],
  pedras: Record<string, number>,
): Promise<ResultadoAcaoJogo> {
  const ctx = await exigirAdmin();
  const jogo = await carregarJogo(ctx.db, roundId);
  if (!jogo) return { ok: false, erro: "Rodada não encontrada." };
  if (jogo.rodada.status !== "em_andamento") {
    return { ok: false, erro: "A rodada não está em andamento.", painel: montarPainel(jogo) };
  }

  // Confere de novo, no servidor, que o empate continua valendo.
  const r = avaliarConfirmacao(jogo.estado, jogo.cartelas, cartelaIds[0]);
  if (r.status !== "ok" || r.grupo.length < 2) {
    return { ok: false, erro: "O empate mudou. Confira o painel e confirme de novo.", painel: montarPainel(jogo) };
  }
  const grupo = new Map<string, Fechamento>(r.grupo.map((g) => [g.cartelaId, g]));
  if (cartelaIds.length !== grupo.size || cartelaIds.some((id) => !grupo.has(id))) {
    return { ok: false, erro: "O empate mudou. Confira o painel e confirme de novo.", painel: montarPainel(jogo) };
  }

  const maximo = jogo.formato.maximo;
  for (const id of cartelaIds) {
    const p = pedras[id];
    if (!Number.isInteger(p) || p < 1 || p > maximo) {
      return { ok: false, erro: `Informe a pedra de cada cartela (1 a ${maximo}).`, painel: montarPainel(jogo) };
    }
  }

  const ordem = ordenarPorPedras(Object.fromEntries(cartelaIds.map((id) => [id, pedras[id]])));
  if (!ordem.ok) return { ok: false, repetirPedras: ordem.repetir, erro: ordem.motivo };

  const instanciaPorCartela = Object.fromEntries([...grupo].map(([id, g]) => [id, g.instanciaId]));
  const resultado = aplicarDesempate(jogo.estado.config, premiosRestantes(jogo.estado), ordem.ordem, instanciaPorCartela);
  const premiacoes = resultado.premiacoes.map((p) => ({ ...p, fechadoNoSorteio: grupo.get(p.cartelaId)!.fechadoNoSorteio }));

  const agora = new Date().toISOString();
  const erro = await premiar(ctx, jogo, premiacoes, resultado.consumidas, "alerta", false, agora);
  await ctx.db.from("tiebreaks").insert({
    created_at: agora,
    organization_id: ctx.organizationId,
    round_id: roundId,
    posicao_premio: jogo.estado.premiacoes.length + 1,
    card_ids: cartelaIds,
    pedras,
    ordem_final: ordem.ordem,
    resolvido_por: ctx.user.id,
  });

  const atualizado = (await carregarJogo(ctx.db, roundId))!;
  if (erro) return { ok: false, erro, painel: montarPainel(atualizado) };
  const nomes = premiacoes.map((p) => nomeDe(jogo, p.cartelaId));
  return {
    ok: true,
    mensagem:
      nomes.length > 1
        ? `Desempate registrado: ${nomes.join(", ")} levaram os próximos prêmios.`
        : `${nomes[0]} venceu o desempate!`,
    painel: montarPainel(atualizado),
  };
}

/** Conferência manual: busca por nome, código ou série e mostra se a cartela tem bingo. */
export async function conferirCartela(roundId: string, termo: string): Promise<CartelaConferida[]> {
  const { db } = await exigirAdmin();
  const jogo = await carregarJogo(db, roundId);
  if (!jogo) return [];
  const t = termo.trim().toLowerCase();
  if (!t) return [];
  const achadas = jogo.cartelas
    .filter((c) => c.nome.toLowerCase().includes(t) || c.codigo.toLowerCase() === t || c.serial?.toLowerCase() === t)
    .slice(0, 6);

  return achadas.map((c) => {
    const r = verificarCartela(jogo.estado, c);
    const inst = r.instancia
      ? instanciaPorId(jogo.formato, padraoPorInstancia(r.instancia.id), r.instancia.id)
      : undefined;
    return {
      ...meta(c),
      grade: c.grade,
      status: r.status,
      mensagem: MENSAGEM_STATUS[r.status],
      instancia: inst
        ? { id: inst.id, rotulo: inst.rotulo, posicoes: inst.posicoes.map(([a, b]) => [a, b] as [number, number]) }
        : null,
      faltam: r.faltam ?? null,
    };
  });
}

/**
 * Desfaz a premiação mais recente (um ganhador, ou todos os prêmios de um mesmo desempate):
 * limpa os ganhadores, devolve ao jogo quem perdeu o desempate, reabre a rodada se ela
 * tinha encerrado sozinha e registra tudo no histórico.
 */
export async function desfazerPremiacao(roundId: string): Promise<ResultadoAcaoJogo> {
  const ctx = await exigirAdmin();
  const { db, organizationId, user } = ctx;
  const jogo = await carregarJogo(db, roundId);
  if (!jogo) return { ok: false, erro: "Rodada não encontrada." };

  const lote = loteMaisRecente(jogo.premios);
  if (!lote.length) return { ok: false, erro: "Nenhum prêmio para desfazer.", painel: montarPainel(jogo) };
  const desde = lote[0].awarded_at!;
  const cartelas = lote.map((p) => p.winner_card_id!);
  const nomes = cartelas.map((id) => nomeDe(jogo, id));

  // A rodada precisaria reabrir; não pode haver outra em andamento no evento.
  if (jogo.rodada.status === "encerrada" && encerradaPeloLote(jogo.rodada.endedAt, desde)) {
    const { data: outra } = await db
      .from("rounds")
      .select("ordem")
      .eq("event_id", jogo.rodada.eventId)
      .eq("status", "em_andamento")
      .neq("id", roundId)
      .maybeSingle();
    if (outra) {
      return {
        ok: false,
        erro: `Para desfazer, esta rodada precisa reabrir. Encerre antes a rodada ${outra.ordem}, que está em andamento.`,
        painel: montarPainel(jogo),
      };
    }
  }

  // 1. Limpa os ganhadores do lote (só se ninguém mexeu nesse meio tempo).
  const { data: limpos, error } = await db
    .from("prizes")
    .update({ winner_card_id: null, instancia: null, fechado_no_sorteio: null, awarded_at: null })
    .eq("round_id", roundId)
    .in(
      "posicao",
      lote.map((p) => p.posicao),
    )
    .eq("awarded_at", desde)
    .select("posicao");
  if (error || limpos?.length !== lote.length) {
    return { ok: false, erro: "A premiação mudou em outro aparelho. Confira o painel.", painel: montarPainel(jogo) };
  }

  // 2. Desfaz o que a mesma confirmação gravou depois: perdedores de desempate e o registro do desempate.
  await db.from("consumed_instances").delete().eq("round_id", roundId).gte("created_at", desde);
  await db.from("tiebreaks").delete().eq("round_id", roundId).gte("created_at", desde);

  // 3. Pedidos: os feitos pelo celular voltam a "pendente"; os demais registros dessa confirmação ficam como rejeitados.
  await db
    .from("claims")
    .update({ status: "pendente" })
    .eq("round_id", roundId)
    .eq("origem", "botao")
    .eq("status", "confirmada")
    .in("card_id", cartelas);
  await db
    .from("claims")
    .update({ status: "rejeitada" })
    .eq("round_id", roundId)
    .eq("status", "confirmada")
    .neq("origem", "botao")
    .in("card_id", cartelas)
    .gte("created_at", desde);

  // 4. Reabre a rodada se ela encerrou sozinha com esse prêmio.
  const reaberta = jogo.rodada.status === "encerrada" && encerradaPeloLote(jogo.rodada.endedAt, desde);
  if (reaberta) {
    await db.from("rounds").update({ status: "em_andamento", ended_at: null }).eq("id", roundId);
  }

  await db.from("audit_log").insert({
    organization_id: organizationId,
    actor: user.id,
    acao: "desfazer_premiacao",
    payload: {
      round_id: roundId,
      premios: lote.map((p) => ({ posicao: p.posicao, card_id: p.winner_card_id, instancia: p.instancia })),
      rodada_reaberta: reaberta,
    },
  });

  await avisarMudanca(jogo.evento.tvToken);
  revalidatePath(`/gestor/evento/${jogo.rodada.eventId}`);
  const atualizado = (await carregarJogo(db, roundId))!;
  const posicoes = lote.map((p) => `${p.posicao}º`).join(" e ");
  return {
    ok: true,
    mensagem: `Premiação desfeita: ${posicoes} prêmio de ${nomes.join(" e ")} voltou a valer.${
      reaberta ? " A rodada foi reaberta." : ""
    }`,
    painel: montarPainel(atualizado),
  };
}
