"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { normalizarPadroes, numeroValido, validarFormato, type Formato } from "@/lib/engine";
import { CAMPOS_FORMATO, formatoDoEvento } from "@/lib/formato-evento";
import { exigirAdmin } from "@/lib/server/contexto";
import { carregarSorteios } from "@/lib/server/rodada";
import { avisarMudanca } from "@/lib/server/tempo-real";

export type EstadoForm = { erro?: string; ok?: string } | undefined;

const marcado = (v: FormDataEntryValue | null) => v === "on" || v === "true";

// ---------------------------------------------------------------------------
// Evento
// ---------------------------------------------------------------------------

const esquemaEvento = z.object({
  nome: z.string().trim().min(1, "Informe o nome do evento.").max(120),
  data: z.string().trim().optional(),
  formato: z.enum(["75", "90"], { message: "Escolha o formato da cartela." }),
  numeroMaximo: z.coerce.number().int(),
});

/** Lê e valida o formato da cartela enviado pelo formulário do evento. */
function lerEvento(form: FormData) {
  const dados = esquemaEvento.safeParse({
    nome: form.get("nome"),
    data: form.get("data") || undefined,
    formato: form.get("formato"),
    numeroMaximo: form.get("numero_maximo") ?? 75,
  });
  if (!dados.success) return { erro: dados.error.issues[0].message } as const;
  const d = dados.data;
  const formato: Formato =
    d.formato === "90"
      ? { layout: "90", maximo: 90, centroLivre: false }
      : { layout: "75", maximo: d.numeroMaximo, centroLivre: marcado(form.get("centro_livre")) };
  const erro = validarFormato(formato);
  if (erro) return { erro } as const;
  return {
    valores: {
      nome: d.nome,
      data: d.data || null,
      formato: formato.layout,
      numero_maximo: formato.maximo,
      centro_livre: formato.centroLivre,
      cartela_digital: marcado(form.get("cartela_digital")),
      aviso_marcacao: marcado(form.get("aviso_marcacao")),
    },
  } as const;
}

export async function criarEvento(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const { db, organizationId } = await exigirAdmin();
  const lido = lerEvento(form);
  if ("erro" in lido) return { erro: lido.erro };

  const { data, error } = await db
    .from("events")
    .insert({ organization_id: organizationId, ...lido.valores })
    .select("id")
    .single();
  if (error) return { erro: "Não foi possível criar o evento." };

  redirect(`/gestor/evento/${data.id}`);
}

export async function atualizarEvento(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const { db } = await exigirAdmin();
  const id = String(form.get("id"));
  const lido = lerEvento(form);
  if ("erro" in lido) return { erro: lido.erro };

  const { error } = await db.from("events").update(lido.valores).eq("id", id);
  if (error) {
    return {
      erro: error.message.includes("formato")
        ? "O formato não pode mudar depois que cartelas foram cadastradas."
        : "Não foi possível salvar.",
    };
  }
  revalidatePath(`/gestor/evento/${id}`);
  return { ok: "Evento salvo." };
}

// ---------------------------------------------------------------------------
// Rodadas
// ---------------------------------------------------------------------------

const esquemaRodada = z.object({
  eventId: z.uuid(),
  qtdPremios: z.coerce.number().int().min(1, "Mínimo de 1 prêmio.").max(50, "Máximo de 50 prêmios."),
  modoDormido: z.enum(["ate_proximo_numero", "qualquer_momento"]),
  modoEmpate: z.enum(["volta_ao_jogo", "leva_proximo"]),
});

export async function criarRodada(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const { db, organizationId } = await exigirAdmin();
  const dados = esquemaRodada.safeParse({
    eventId: form.get("event_id"),
    qtdPremios: form.get("qtd_premios"),
    modoDormido: form.get("modo_dormido"),
    modoEmpate: form.get("modo_empate"),
  });
  if (!dados.success) return { erro: dados.error.issues[0].message };
  const d = dados.data;

  const { data: evento } = await db.from("events").select(CAMPOS_FORMATO).eq("id", d.eventId).single();
  if (!evento) return { erro: "Evento não encontrado." };
  const padroes = normalizarPadroes(
    formatoDoEvento(evento),
    form.getAll("padroes").map((v) => String(v)),
  );
  if (!padroes.ok) return { erro: padroes.erro };

  const { data: ultima } = await db
    .from("rounds")
    .select("ordem")
    .eq("event_id", d.eventId)
    .order("ordem", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data: rodada, error } = await db
    .from("rounds")
    .insert({
      organization_id: organizationId,
      event_id: d.eventId,
      ordem: (ultima?.ordem ?? 0) + 1,
      padroes: padroes.padroes,
      qtd_premios: d.qtdPremios,
      repetir_ganhador: marcado(form.get("repetir_ganhador")),
      modo_dormido: d.modoDormido,
      modo_empate: d.modoEmpate,
    })
    .select("id")
    .single();
  if (error || !rodada) return { erro: "Não foi possível criar a rodada." };

  const premios = Array.from({ length: d.qtdPremios }, (_, i) => ({
    organization_id: organizationId,
    round_id: rodada.id,
    posicao: i + 1,
    descricao: String(form.get(`premio_${i + 1}`) ?? "").trim() || null,
  }));
  const { error: erroPremios } = await db.from("prizes").insert(premios);
  if (erroPremios) return { erro: "Rodada criada, mas os prêmios não foram salvos." };

  revalidatePath(`/gestor/evento/${d.eventId}`);
  return { ok: "Rodada criada." };
}

async function eventoDaRodada(db: Awaited<ReturnType<typeof exigirAdmin>>["db"], roundId: string) {
  const { data } = await db
    .from("rounds")
    .select("id, event_id, status, events(tv_token)")
    .eq("id", roundId)
    .single();
  if (!data) throw new Error("Rodada não encontrada.");
  const ev = data.events as unknown as { tv_token: string };
  return { rodada: data, tvToken: ev.tv_token };
}

export async function iniciarRodada(roundId: string): Promise<EstadoForm> {
  const { db } = await exigirAdmin();
  const { rodada, tvToken } = await eventoDaRodada(db, roundId);
  if (rodada.status !== "rascunho") return { erro: "Esta rodada já foi iniciada." };

  const { data: emAndamento } = await db
    .from("rounds")
    .select("ordem")
    .eq("event_id", rodada.event_id)
    .eq("status", "em_andamento")
    .maybeSingle();
  if (emAndamento) return { erro: `Encerre a rodada ${emAndamento.ordem} antes de iniciar outra.` };

  await db
    .from("rounds")
    .update({ status: "em_andamento", started_at: new Date().toISOString() })
    .eq("id", roundId);
  await db.from("events").update({ status: "em_andamento" }).eq("id", rodada.event_id);

  await avisarMudanca(tvToken);
  revalidatePath(`/gestor/evento/${rodada.event_id}`);
  redirect(`/gestor/evento/${rodada.event_id}/rodada/${roundId}`);
}

export async function encerrarRodada(roundId: string): Promise<EstadoForm> {
  const { db, organizationId, user } = await exigirAdmin();
  const { rodada, tvToken } = await eventoDaRodada(db, roundId);
  if (rodada.status !== "em_andamento") return { erro: "Esta rodada não está em andamento." };

  await db
    .from("rounds")
    .update({ status: "encerrada", ended_at: new Date().toISOString() })
    .eq("id", roundId);
  await db.from("audit_log").insert({
    organization_id: organizationId,
    actor: user.id,
    acao: "encerrar_rodada_manual",
    payload: { round_id: roundId },
  });

  await avisarMudanca(tvToken);
  revalidatePath(`/gestor/evento/${rodada.event_id}`);
  return { ok: "Rodada encerrada." };
}

export async function excluirRodada(roundId: string): Promise<EstadoForm> {
  const { db } = await exigirAdmin();
  const { rodada } = await eventoDaRodada(db, roundId);
  if (rodada.status !== "rascunho") return { erro: "Só é possível excluir rodadas não iniciadas." };
  await db.from("rounds").delete().eq("id", roundId);
  revalidatePath(`/gestor/evento/${rodada.event_id}`);
  return { ok: "Rodada excluída." };
}

// ---------------------------------------------------------------------------
// Sorteio
// ---------------------------------------------------------------------------

export type ResultadoSorteio = { ok: true; sorteios: number[] } | { ok: false; erro: string; sorteios?: number[] };

export async function obterSorteios(roundId: string): Promise<ResultadoSorteio> {
  const { db } = await exigirAdmin();
  return { ok: true, sorteios: await carregarSorteios(db, roundId) };
}

export async function registrarNumero(roundId: string, numero: number): Promise<ResultadoSorteio> {
  const { db, organizationId, user } = await exigirAdmin();
  const { data: rodada } = await db
    .from("rounds")
    .select(`id, status, events(tv_token, ${CAMPOS_FORMATO})`)
    .eq("id", roundId)
    .single();
  if (!rodada) return { ok: false, erro: "Rodada não encontrada." };
  const ev = rodada.events as unknown as {
    tv_token: string;
    formato: string;
    numero_maximo: number;
    centro_livre: boolean;
  };
  const formato = formatoDoEvento(ev);

  if (rodada.status !== "em_andamento") return { ok: false, erro: "A rodada não está em andamento." };
  if (!numeroValido(formato, numero)) {
    return { ok: false, erro: `Número inválido. Use de 1 a ${formato.maximo}.` };
  }

  const sorteios = await carregarSorteios(db, roundId);
  if (sorteios.includes(numero)) return { ok: false, erro: `O ${numero} já foi sorteado.`, sorteios };

  const { error } = await db.from("draws").insert({
    organization_id: organizationId,
    round_id: roundId,
    numero,
    ordem: sorteios.length,
    created_by: user.id,
  });
  if (error) {
    // Conflito: outro dispositivo registrou ao mesmo tempo. Devolve o estado real.
    const atual = await carregarSorteios(db, roundId);
    return {
      ok: false,
      erro: atual.includes(numero)
        ? `O ${numero} já foi sorteado.`
        : "Outro número foi registrado ao mesmo tempo. Confira e tente de novo.",
      sorteios: atual,
    };
  }

  await avisarMudanca(ev.tv_token);
  return { ok: true, sorteios: [...sorteios, numero] };
}

export async function desfazerUltimo(roundId: string): Promise<ResultadoSorteio> {
  const { db, organizationId, user } = await exigirAdmin();
  const { rodada, tvToken } = await eventoDaRodada(db, roundId);
  if (rodada.status !== "em_andamento") return { ok: false, erro: "A rodada não está em andamento." };

  const { data: ultimo } = await db
    .from("draws")
    .select("id, numero, ordem")
    .eq("round_id", roundId)
    .eq("desfeito", false)
    .order("ordem", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!ultimo) return { ok: false, erro: "Nenhum número para desfazer." };

  const { count: premiosComEsse } = await db
    .from("prizes")
    .select("posicao", { count: "exact", head: true })
    .eq("round_id", roundId)
    .eq("fechado_no_sorteio", ultimo.ordem)
    .not("winner_card_id", "is", null);
  if (premiosComEsse) {
    return { ok: false, erro: `O ${ultimo.numero} fechou um prêmio já entregue e não pode ser desfeito.` };
  }

  await db.from("draws").update({ desfeito: true }).eq("id", ultimo.id);
  await db.from("audit_log").insert({
    organization_id: organizationId,
    actor: user.id,
    acao: "desfazer_numero",
    payload: { round_id: roundId, numero: ultimo.numero, ordem: ultimo.ordem },
  });

  await avisarMudanca(tvToken);
  return { ok: true, sorteios: await carregarSorteios(db, roundId) };
}

// ---------------------------------------------------------------------------
// Excluir evento
// ---------------------------------------------------------------------------

export async function excluirEvento(eventId: string): Promise<EstadoForm> {
  const { db, organizationId, user } = await exigirAdmin();
  const { data: evento } = await db.from("events").select("id, nome").eq("id", eventId).maybeSingle();
  if (!evento) return { erro: "Evento não encontrado." };

  // Fotos das cartelas: <org>/<evento>/...
  const pasta = `${organizationId}/${eventId}`;
  const { data: fotos } = await db.storage.from("cartelas").list(pasta, { limit: 1000 });
  if (fotos?.length) {
    await db.storage.from("cartelas").remove(fotos.map((f) => `${pasta}/${f.name}`));
  }

  const { error } = await db.from("events").delete().eq("id", eventId);
  if (error) return { erro: "Não foi possível excluir o evento." };

  await db.from("audit_log").insert({
    organization_id: organizationId,
    actor: user.id,
    acao: "excluir_evento",
    payload: { event_id: eventId, nome: evento.nome },
  });
  revalidatePath("/gestor");
  return { ok: `Evento "${evento.nome}" excluído.` };
}
