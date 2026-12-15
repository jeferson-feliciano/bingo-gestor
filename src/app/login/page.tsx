"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Logo } from "@/components/logo";
import { cx } from "@/components/ui";
import { criarClienteNavegador } from "@/lib/supabase/client";
import { emailDeLogin } from "@/lib/usuario";

function FormLogin() {
  const router = useRouter();
  const params = useSearchParams();
  const [acesso, setAcesso] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    setEnviando(true);
    const supabase = criarClienteNavegador();
    const { error } = await supabase.auth.signInWithPassword({ email: emailDeLogin(acesso), password: senha });
    setEnviando(false);
    if (error) {
      setErro("Usuário, e-mail ou senha incorretos.");
      return;
    }
    // Só volta para páginas do próprio sistema.
    const voltar = params.get("voltar");
    router.replace(voltar && voltar.startsWith("/") && !voltar.startsWith("//") ? voltar : "/gestor");
    router.refresh();
  }

  return (
    <form onSubmit={entrar} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1">
        <span className={cx.rotulo}>Usuário ou e-mail</span>
        <input
          type="text"
          required
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          value={acesso}
          onChange={(e) => setAcesso(e.target.value)}
          className={cx.campo}
        />
      </label>
      <label className="flex flex-col gap-1">
        <span className={cx.rotulo}>Senha</span>
        <input
          type="password"
          required
          autoComplete="current-password"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          className={cx.campo}
        />
      </label>
      {erro && <p className={cx.erro}>{erro}</p>}
      <button
        disabled={enviando}
        className={`${cx.botao} mt-2 w-full text-lg`}
      >
        {enviando ? "Entrando..." : "Entrar"}
      </button>
      <Link
        href="/login/esqueci"
        className="self-center py-2 text-sm font-semibold text-apagado underline underline-offset-4 hover:text-tinta"
      >
        Esqueci minha senha
      </Link>
    </form>
  );
}

export default function PaginaLogin() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-8 p-6">
      <Logo />
      <div className={`${cx.painel} flex flex-col gap-6 p-6`}>
        <h1 className="text-2xl font-extrabold tracking-tight">Entrar na sua conta</h1>
        <Suspense>
          <FormLogin />
        </Suspense>
      </div>
    </main>
  );
}
