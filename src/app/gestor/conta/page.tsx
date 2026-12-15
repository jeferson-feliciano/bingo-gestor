import Link from "next/link";
import { Suspense } from "react";
import { cx } from "@/components/ui";
import { exigirMembro } from "@/lib/server/contexto";
import { nomeDeAcesso, usuarioDoEmail } from "@/lib/usuario";
import { TrocarSenha } from "./trocar-senha";

export default function PaginaConta() {
  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-4 py-8 sm:px-6">
      <Link href="/gestor" className={cx.voltar}>
        Voltar para eventos
      </Link>
      <h1 className={`${cx.titulo} mt-2`}>Minha conta</h1>
      <Suspense fallback={<p className="mt-6 text-apagado">Carregando…</p>}>
        <Conta />
      </Suspense>
    </main>
  );
}

async function Conta() {
  const { user, papel } = await exigirMembro();
  const usuario = usuarioDoEmail(user.email);
  return (
    <div className="mt-6 flex flex-col gap-6">
      <div className={`${cx.painel} p-5 sm:p-6`}>
        <p className="text-sm text-apagado">{usuario ? "Você entra com o usuário" : "Você entra com o e-mail"}</p>
        <p className="wrap-anywhere text-lg font-bold">{nomeDeAcesso(user.email)}</p>
        <p className="mt-1 text-sm text-apagado">{papel === "admin" ? "Gestor" : "Ajudante"}</p>
      </div>
      <section className={`${cx.painel} p-5 sm:p-6`} aria-labelledby="titulo-senha">
        <h2 id="titulo-senha" className="mb-1 text-xl font-extrabold tracking-tight">
          Trocar senha
        </h2>
        <p className="mb-6 text-sm text-apagado">Recebeu uma senha inicial do gestor? Troque por uma só sua.</p>
        <TrocarSenha email={user.email ?? ""} />
      </section>
    </div>
  );
}
