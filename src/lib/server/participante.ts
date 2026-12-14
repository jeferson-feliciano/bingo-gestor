import "server-only";

import type { Formato, Grade } from "@/lib/engine";
import type { EstadoPublico } from "@/lib/estado-publico";
import { formatoDoEvento } from "@/lib/formato-evento";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { carregarEstadoPublico } from "./rodada";

export interface DadosParticipante {
  nome: string;
  evento: { nome: string; formato: Formato; avisoMarcacao: boolean; tvToken: string };
  cartelas: { codigo: string; serial: string | null; grade: Grade }[];
  estado: EstadoPublico;
}

/** Valida o token do QR code e devolve as cartelas da pessoa e o estado do jogo. */
export async function dadosDoParticipante(token: string): Promise<DadosParticipante | null> {
  if (!/^[a-f0-9]{64}$/.test(token)) return null;
  const db = criarClienteAdmin();
  const { data: p } = await db
    .from("participants")
    .select(
      "nome, token_revogado, events(id, nome, tv_token, aviso_marcacao, formato, numero_maximo, centro_livre), cards(codigo_interno, serial, grade, created_at)",
    )
    .eq("access_token", token)
    .maybeSingle();
  if (!p || p.token_revogado) return null;

  const ev = p.events as unknown as {
    id: string;
    nome: string;
    tv_token: string;
    aviso_marcacao: boolean;
    formato: string;
    numero_maximo: number;
    centro_livre: boolean;
  };
  const formato = formatoDoEvento(ev);
  const estado = await carregarEstadoPublico(db, { id: ev.id, nome: ev.nome, formato });
  const cartelas = (p.cards as { codigo_interno: string; serial: string | null; grade: Grade; created_at: string }[])
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .map((c) => ({ codigo: c.codigo_interno, serial: c.serial, grade: c.grade }));

  return {
    nome: p.nome,
    evento: { nome: ev.nome, formato, avisoMarcacao: ev.aviso_marcacao, tvToken: ev.tv_token },
    cartelas,
    estado,
  };
}
