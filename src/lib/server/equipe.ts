import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

/** Quem é o administrador principal (dono) da organização. */
export async function donoDaOrganizacao(db: SupabaseClient, organizationId: string): Promise<string | null> {
  const { data } = await db.from("organizations").select("dono").eq("id", organizationId).maybeSingle();
  return (data?.dono as string | null) ?? null;
}
