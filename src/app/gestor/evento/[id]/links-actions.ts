"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { exigirAdmin } from "@/lib/server/contexto";
import { avisarMudanca } from "@/lib/server/tempo-real";

/** Mesmo formato dos tokens do banco: 64 caracteres hexadecimais (256 bits). */
function novoToken() {
  return randomBytes(32).toString("hex");
}

export type ResultadoNovoLink = { ok: true; token: string } | { ok: false; erro: string };

/** Cancela o link do participante e cria outro. O QR code antigo para de funcionar na hora. */
export async function novoLinkParticipante(eventId: string, participantId: string): Promise<ResultadoNovoLink> {
  const { db, organizationId, user } = await exigirAdmin();
  const token = novoToken();
  const { data, error } = await db
    .from("participants")
    .update({ access_token: token, token_revogado: false })
    .eq("id", participantId)
    .eq("event_id", eventId)
    .select("id")
    .maybeSingle();
  if (error || !data) return { ok: false, erro: "Não foi possível gerar o novo link." };

  await db.from("audit_log").insert({
    organization_id: organizationId,
    actor: user.id,
    acao: "novo_link_participante",
    payload: { participant_id: participantId },
  });
  revalidatePath(`/gestor/evento/${eventId}/cartelas`);
  return { ok: true, token };
}

/** Cancela o link da TV e cria outro. A TV aberta com o link antigo para de atualizar. */
export async function novoLinkTV(eventId: string): Promise<ResultadoNovoLink> {
  const { db, organizationId, user } = await exigirAdmin();
  const { data: antes } = await db.from("events").select("tv_token").eq("id", eventId).maybeSingle();
  const token = novoToken();
  const { data, error } = await db
    .from("events")
    .update({ tv_token: token })
    .eq("id", eventId)
    .select("id")
    .maybeSingle();
  if (error || !data) return { ok: false, erro: "Não foi possível gerar o novo link da TV." };

  // Quem ainda estiver no link antigo busca o estado de novo e passa a ver "link inválido".
  if (antes?.tv_token) await avisarMudanca(antes.tv_token as string);
  await db.from("audit_log").insert({
    organization_id: organizationId,
    actor: user.id,
    acao: "novo_link_tv",
    payload: { event_id: eventId },
  });
  revalidatePath(`/gestor/evento/${eventId}`, "layout");
  return { ok: true, token };
}
