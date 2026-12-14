import "server-only";

import { redirect } from "next/navigation";
import { criarClienteServidor } from "@/lib/supabase/server";

export type Papel = "admin" | "auxiliar";

/**
 * Garante usuário logado e membro de uma organização.
 * No primeiro acesso (V1) cria a organização e o torna admin.
 */
export async function exigirMembro() {
  const db = await criarClienteServidor();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) redirect("/login");

  let { data: membro } = await db
    .from("organization_members")
    .select("organization_id, papel")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  if (!membro) {
    await db.rpc("criar_minha_organizacao", { p_nome: "Minha organização" });
    ({ data: membro } = await db
      .from("organization_members")
      .select("organization_id, papel")
      .eq("user_id", user.id)
      .limit(1)
      .maybeSingle());
  }
  if (!membro) throw new Error("Não foi possível identificar sua organização.");

  return {
    db,
    user,
    organizationId: membro.organization_id as string,
    papel: membro.papel as Papel,
  };
}

/** Igual a exigirMembro, mas recusa auxiliares. */
export async function exigirAdmin() {
  const ctx = await exigirMembro();
  if (ctx.papel !== "admin") throw new Error("Apenas o gestor pode fazer isso.");
  return ctx;
}
