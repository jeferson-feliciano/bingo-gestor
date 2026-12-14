import "server-only";

import type { EstadoPublico } from "@/lib/estado-publico";
import { CAMPOS_FORMATO, formatoDoEvento } from "@/lib/formato-evento";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { carregarEstadoPublico } from "./rodada";

/** Valida o token da TV e devolve o estado público do evento (ou null se o token não existir). */
export async function estadoDaTV(token: string): Promise<EstadoPublico | null> {
  if (!/^[a-f0-9]{64}$/.test(token)) return null;
  const db = criarClienteAdmin();
  const { data: evento } = await db
    .from("events")
    .select(`id, nome, ${CAMPOS_FORMATO}`)
    .eq("tv_token", token)
    .maybeSingle();
  if (!evento) return null;
  return carregarEstadoPublico(db, { id: evento.id, nome: evento.nome, formato: formatoDoEvento(evento) });
}
