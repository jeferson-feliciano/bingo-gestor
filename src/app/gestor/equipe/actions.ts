"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { exigirAdmin } from "@/lib/server/contexto";
import { donoDaOrganizacao } from "@/lib/server/equipe";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { emailDeLogin, MENSAGEM_USUARIO, normalizarUsuario, REGRA_USUARIO } from "@/lib/usuario";
import type { EstadoForm } from "../actions";

const esquemaMembro = z.object({
  // Usuário (sem @) ou e-mail.
  acesso: z
    .string()
    .trim()
    .min(1, "Informe o usuário ou o e-mail.")
    .superRefine((v, ctx) => {
      if (v.includes("@")) {
        if (!z.email().safeParse(v).success) ctx.addIssue({ code: "custom", message: "Informe um e-mail válido." });
      } else if (!REGRA_USUARIO.test(normalizarUsuario(v))) {
        ctx.addIssue({ code: "custom", message: MENSAGEM_USUARIO });
      }
    }),
  senha: z.string().min(8, "A senha inicial precisa ter pelo menos 8 caracteres."),
  papel: z.enum(["admin", "auxiliar"], { message: "Escolha o papel." }),
});

/** Cria a conta (se ainda não existir) e coloca a pessoa na equipe. */
export async function adicionarMembro(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const { db, organizationId } = await exigirAdmin();
  const dados = esquemaMembro.safeParse({
    acesso: form.get("acesso"),
    senha: form.get("senha"),
    papel: form.get("papel"),
  });
  if (!dados.success) return { erro: dados.error.issues[0].message };
  const { acesso, senha, papel } = dados.data;
  const porUsuario = !acesso.includes("@");
  const usuario = porUsuario ? normalizarUsuario(acesso) : null;
  const email = emailDeLogin(acesso);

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
    if (porUsuario) return { erro: `O usuário ${usuario} já existe. Escolha outro nome.` };
    // Já tem conta: só adiciona à equipe (a senha dela não muda).
    for (let page = 1; page <= 20 && !userId; page++) {
      const { data } = await admin.auth.admin.listUsers({ page, perPage: 200 });
      const achado = data?.users.find((u) => u.email?.toLowerCase() === email);
      if (achado) userId = achado.id;
      if (!data || data.users.length < 200) break;
    }
    contaExistente = Boolean(userId);
  }
  if (!userId) {
    if (error) console.error("Falha ao criar conta da equipe", error.message);
    return {
      erro: porUsuario
        ? "Não foi possível criar o usuário. Tente outro nome."
        : "Não foi possível criar a conta. Confira o e-mail e tente de novo.",
    };
  }

  const { error: erroMembro } = await db
    .from("organization_members")
    .insert({ organization_id: organizationId, user_id: userId, papel, email: porUsuario ? null : email, usuario });
  if (erroMembro) {
    return {
      erro: erroMembro.code === "23505" ? "Essa pessoa já faz parte da equipe." : "Não foi possível adicionar.",
    };
  }

  revalidatePath("/gestor/equipe");
  const quem = usuario ?? email;
  return {
    ok: contaExistente
      ? `${quem} já tinha conta e entrou na equipe. Ela usa a senha que já tinha.`
      : `${quem} entrou na equipe. Passe o ${porUsuario ? "usuário" : "e-mail"} e a senha inicial para essa pessoa.`,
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
  if (papel !== "admin" && userId === (await donoDaOrganizacao(db, organizationId))) {
    return { erro: "O administrador principal precisa continuar como gestor." };
  }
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

/**
 * Exclui a pessoa da equipe (só o administrador principal). Se ela não participa de outra equipe,
 * a conta de acesso também é apagada: o login deixa de funcionar e o nome de usuário fica livre.
 */
export async function removerMembro(userId: string): Promise<EstadoForm> {
  const { db, organizationId, user } = await exigirAdmin();
  if (user.id !== (await donoDaOrganizacao(db, organizationId))) {
    return { erro: "Só o administrador principal pode excluir pessoas da equipe." };
  }
  if (userId === user.id) return { erro: "Você não pode excluir a si mesmo." };

  const { data: removidos, error } = await db
    .from("organization_members")
    .delete()
    .eq("organization_id", organizationId)
    .eq("user_id", userId)
    .select("user_id");
  if (error || !removidos?.length) return { erro: "Não foi possível excluir." };

  const admin = criarClienteAdmin();
  const { count } = await admin
    .from("organization_members")
    .select("user_id", { count: "exact", head: true })
    .eq("user_id", userId);
  let aviso = "";
  if ((count ?? 0) === 0) {
    const { error: erroConta } = await admin.auth.admin.deleteUser(userId);
    if (erroConta) {
      console.error("Falha ao apagar a conta", erroConta.message);
      aviso = " A conta de acesso não pôde ser apagada, mas ela já não vê nada desta equipe.";
    }
  }

  await db.from("audit_log").insert({
    organization_id: organizationId,
    actor: user.id,
    acao: "excluir_membro",
    payload: { user_id: userId },
  });
  revalidatePath("/gestor/equipe");
  return { ok: `Pessoa excluída da equipe.${aviso}` };
}

/**
 * Define uma senha nova para alguém da equipe que esqueceu a dela (só o administrador principal).
 * A própria senha cada um troca em Minha conta.
 */
export async function redefinirSenhaMembro(userId: string, senha: string): Promise<EstadoForm> {
  const { db, organizationId, user } = await exigirAdmin();
  if (user.id !== (await donoDaOrganizacao(db, organizationId))) {
    return { erro: "Só o administrador principal pode definir a senha de outra pessoa." };
  }
  if (userId === user.id) return { erro: "Para a sua senha, use Minha conta." };
  if (senha.length < 8) return { erro: "A nova senha precisa ter pelo menos 8 caracteres." };

  const { data: membro } = await db
    .from("organization_members")
    .select("user_id")
    .eq("organization_id", organizationId)
    .eq("user_id", userId)
    .maybeSingle();
  if (!membro) return { erro: "Essa pessoa não está na sua equipe." };

  const { error } = await criarClienteAdmin().auth.admin.updateUserById(userId, { password: senha });
  if (error) {
    console.error("Falha ao redefinir senha", error.message);
    return {
      erro: /weak|short|characters/i.test(error.message)
        ? "Essa senha é fraca demais. Use uma mais longa, com letras e números."
        : "Não foi possível definir a nova senha.",
    };
  }
  await db.from("audit_log").insert({
    organization_id: organizationId,
    actor: user.id,
    acao: "redefinir_senha_membro",
    payload: { user_id: userId },
  });
  return { ok: "Senha nova definida. Passe para a pessoa; ela pode trocar depois em Minha conta." };
}
