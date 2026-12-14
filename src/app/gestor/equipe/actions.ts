"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { exigirAdmin } from "@/lib/server/contexto";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import type { EstadoForm } from "../actions";

const esquemaMembro = z.object({
  email: z.email("Informe um e-mail válido.").transform((e) => e.trim().toLowerCase()),
  senha: z.string().min(8, "A senha inicial precisa ter pelo menos 8 caracteres."),
  papel: z.enum(["admin", "auxiliar"], { message: "Escolha o papel." }),
});

/** Cria a conta (se ainda não existir) e coloca a pessoa na equipe. */
export async function adicionarMembro(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const { db, organizationId } = await exigirAdmin();
  const dados = esquemaMembro.safeParse({
    email: form.get("email"),
    senha: form.get("senha"),
    papel: form.get("papel"),
  });
  if (!dados.success) return { erro: dados.error.issues[0].message };
  const { email, senha, papel } = dados.data;

  const admin = criarClienteAdmin();
  let userId: string | null = null;
  let contaExistente = false;

  const { data: criado, error } = await admin.auth.admin.createUser({
    email,
    password: senha,
    email_confirm: true,
  });
  if (criado?.user) {
    userId = criado.user.id;
  } else if (error && /already|registered|exists/i.test(error.message)) {
    // Já tem conta: só adiciona à equipe (a senha dela não muda).
    for (let page = 1; page <= 20 && !userId; page++) {
      const { data } = await admin.auth.admin.listUsers({ page, perPage: 200 });
      const achado = data?.users.find((u) => u.email?.toLowerCase() === email);
      if (achado) userId = achado.id;
      if (!data || data.users.length < 200) break;
    }
    contaExistente = Boolean(userId);
  }
  if (!userId) return { erro: "Não foi possível criar a conta. Confira o e-mail e tente de novo." };

  const { error: erroMembro } = await db
    .from("organization_members")
    .insert({ organization_id: organizationId, user_id: userId, papel, email });
  if (erroMembro) {
    return {
      erro: erroMembro.code === "23505" ? "Essa pessoa já faz parte da equipe." : "Não foi possível adicionar.",
    };
  }

  revalidatePath("/gestor/equipe");
  return {
    ok: contaExistente
      ? `${email} já tinha conta e entrou na equipe. Ela usa a senha que já tinha.`
      : `${email} entrou na equipe. Passe o e-mail e a senha inicial para essa pessoa.`,
  };
}

async function contarAdmins(db: Awaited<ReturnType<typeof exigirAdmin>>["db"], organizationId: string) {
  const { count } = await db
    .from("organization_members")
    .select("user_id", { count: "exact", head: true })
    .eq("organization_id", organizationId)
    .eq("papel", "admin");
  return count ?? 0;
}

export async function alterarPapel(userId: string, papel: "admin" | "auxiliar"): Promise<EstadoForm> {
  const { db, organizationId, user } = await exigirAdmin();
  if (userId === user.id && papel !== "admin" && (await contarAdmins(db, organizationId)) <= 1) {
    return { erro: "Você é o único gestor. Promova outra pessoa antes de mudar o seu papel." };
  }
  const { error } = await db
    .from("organization_members")
    .update({ papel })
    .eq("organization_id", organizationId)
    .eq("user_id", userId);
  if (error) return { erro: "Não foi possível alterar o papel." };
  revalidatePath("/gestor/equipe");
  return { ok: "Papel alterado." };
}

export async function removerMembro(userId: string): Promise<EstadoForm> {
  const { db, organizationId, user } = await exigirAdmin();
  if (userId === user.id) return { erro: "Você não pode remover a si mesmo." };
  const { error } = await db
    .from("organization_members")
    .delete()
    .eq("organization_id", organizationId)
    .eq("user_id", userId);
  if (error) return { erro: "Não foi possível remover." };
  revalidatePath("/gestor/equipe");
  return { ok: "Pessoa removida da equipe." };
}
