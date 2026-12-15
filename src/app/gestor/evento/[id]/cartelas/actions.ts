"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { assinaturaGrade, validarGrade, type Grade } from "@/lib/engine";
import { CAMPOS_FORMATO, formatoDoEvento } from "@/lib/formato-evento";
import { exigirMembro } from "@/lib/server/contexto";
import { gradeVazia, leituraDisponivel, lerCartelaDaFoto } from "@/lib/server/leitura-cartela";

export type ResultadoLeituraFoto =
  | {
      ok: true;
      grade: Grade;
      serial: string | null;
      fotoPath: string | null;
      aviso: string | null;
      leituraBruta: unknown;
    }
  | { ok: false; erro: string; grade?: Grade; fotoPath?: string | null };

async function carregarEvento(db: Awaited<ReturnType<typeof exigirMembro>>["db"], eventId: string) {
  const { data } = await db
    .from("events")
    .select(`id, nome, cartela_digital, ${CAMPOS_FORMATO}`)
    .eq("id", eventId)
    .maybeSingle();
  return data;
}

/** Guarda a foto e lê os números com o Claude. A grade volta para o gestor conferir. */
export async function lerCartela(eventId: string, dados: FormData): Promise<ResultadoLeituraFoto> {
  const { db, organizationId } = await exigirMembro();
  const evento = await carregarEvento(db, eventId);
  if (!evento) return { ok: false, erro: "Evento não encontrado." };
  const formato = formatoDoEvento(evento);

  const foto = dados.get("foto");
  const tipos = ["image/jpeg", "image/png", "image/webp"] as const;
  type TipoFoto = (typeof tipos)[number];
  if (!(foto instanceof Blob) || !tipos.includes(foto.type as TipoFoto)) {
    return { ok: false, erro: "Formato de imagem não suportado. Use JPG ou PNG." };
  }
  if (foto.size > 3_500_000) return { ok: false, erro: "Foto grande demais. Tire outra foto." };
  const mediaType = foto.type as TipoFoto;
  const bytes = Buffer.from(await foto.arrayBuffer());
  const base64 = bytes.toString("base64");

  // Guarda a foto (falha aqui não impede a leitura).
  let fotoPath: string | null = `${organizationId}/${eventId}/${randomUUID()}.${mediaType.split("/")[1]}`;
  const { error: erroFoto } = await db.storage
    .from("cartelas")
    .upload(fotoPath, bytes, { contentType: mediaType });
  if (erroFoto) fotoPath = null;

  if (!leituraDisponivel()) {
    return {
      ok: false,
      erro: "A leitura automática ainda não foi ativada. Digite os números olhando a cartela.",
      grade: gradeVazia(formato),
      fotoPath,
    };
  }

  try {
    const r = await lerCartelaDaFoto(formato, base64, mediaType);
    return {
      ok: true,
      grade: r.grade,
      serial: r.serial,
      fotoPath,
      aviso: r.legivel
        ? null
        : `Não deu para ler tudo com segurança${r.observacao ? ` (${r.observacao})` : ""}. Confira com atenção ou tire outra foto.`,
      leituraBruta: r.bruto,
    };
  } catch (e) {
    console.error("Falha na leitura da cartela", e);
    return {
      ok: false,
      erro: "Não consegui ler a foto agora. Tente outra foto ou digite os números.",
      grade: gradeVazia(formato),
      fotoPath,
    };
  }
}

export type ResultadoSalvar =
  | {
      ok: true;
      participante: { id: string; nome: string; token: string };
      codigo: string;
      cartelaDigital: boolean;
    }
  | { ok: false; erro: string };

export interface DadosCartela {
  grade: Grade;
  serial: string;
  nome: string;
  participanteId: string | null;
  fotoPath: string | null;
  leituraBruta: unknown;
}

/** Salva a cartela conferida e liga ao participante (novo ou existente). */
export async function salvarCartela(eventId: string, dados: DadosCartela): Promise<ResultadoSalvar> {
  const { db, organizationId, user } = await exigirMembro();
  const evento = await carregarEvento(db, eventId);
  if (!evento) return { ok: false, erro: "Evento não encontrado." };
  const formato = formatoDoEvento(evento);

  const problemas = validarGrade(formato, dados.grade);
  if (problemas.length) return { ok: false, erro: `Confira a cartela: ${problemas[0].mensagem}` };

  const nome = dados.nome.trim().replace(/\s+/g, " ");
  if (!nome) return { ok: false, erro: "Informe o nome de quem recebeu a cartela." };
  const serial = dados.serial.trim() || null;

  // Participante: existente (do mesmo evento) ou novo.
  let participante: { id: string; nome: string; access_token: string } | null = null;
  let criadoAgora = false;
  if (dados.participanteId) {
    const { data } = await db
      .from("participants")
      .select("id, nome, access_token")
      .eq("id", dados.participanteId)
      .eq("event_id", eventId)
      .maybeSingle();
    participante = data;
  }
  if (!participante) {
    const { data, error } = await db
      .from("participants")
      .insert({ organization_id: organizationId, event_id: eventId, nome })
      .select("id, nome, access_token")
      .single();
    if (error || !data) return { ok: false, erro: "Não foi possível cadastrar o participante." };
    participante = data;
    criadoAgora = true;
  }

  const assinatura = assinaturaGrade(dados.grade);
  const { data: cartela, error } = await db
    .from("cards")
    .insert({
      organization_id: organizationId,
      event_id: eventId,
      participant_id: participante.id,
      serial,
      grade: dados.grade,
      assinatura,
      foto_path: dados.fotoPath,
      leitura_bruta: dados.leituraBruta ?? null,
      created_by: user.id,
    })
    .select("codigo_interno")
    .single();

  if (error || !cartela) {
    if (criadoAgora) await db.from("participants").delete().eq("id", participante.id);
    if (error?.code === "23505") {
      const campo = error.message.includes("serial") ? "serial" : "assinatura";
      const { data: existente } = await db
        .from("cards")
        .select("participants(nome)")
        .eq("event_id", eventId)
        .eq(campo, campo === "serial" ? serial : assinatura)
        .maybeSingle();
      const dono = (existente?.participants as unknown as { nome: string } | null)?.nome;
      return {
        ok: false,
        erro:
          campo === "serial"
            ? `Já existe uma cartela com a série ${serial}${dono ? `, de ${dono}` : ""}.`
            : `Esta cartela já foi cadastrada${dono ? ` para ${dono}` : ""}.`,
      };
    }
    return { ok: false, erro: "Não foi possível salvar a cartela." };
  }

  revalidatePath(`/gestor/evento/${eventId}`);
  revalidatePath(`/gestor/evento/${eventId}/cartelas`);
  return {
    ok: true,
    participante: { id: participante.id, nome: participante.nome, token: participante.access_token },
    codigo: cartela.codigo_interno,
    cartelaDigital: evento.cartela_digital,
  };
}

/** Exclui uma cartela cadastrada errada (e o participante, se ficar sem cartelas). */
export async function excluirCartela(eventId: string, codigo: string): Promise<{ erro?: string }> {
  const { db } = await exigirMembro();
  const { data: cartela } = await db
    .from("cards")
    .select("id, participant_id, foto_path")
    .eq("event_id", eventId)
    .eq("codigo_interno", codigo)
    .maybeSingle();
  if (!cartela) return { erro: "Cartela não encontrada." };
  const { error } = await db.from("cards").delete().eq("id", cartela.id);
  if (error) return { erro: "Só o gestor pode excluir cartelas." };
  if (cartela.foto_path) await db.storage.from("cartelas").remove([cartela.foto_path]);
  const { count } = await db
    .from("cards")
    .select("id", { count: "exact", head: true })
    .eq("participant_id", cartela.participant_id);
  if (!count) await db.from("participants").delete().eq("id", cartela.participant_id);
  revalidatePath(`/gestor/evento/${eventId}/cartelas`);
  return {};
}
