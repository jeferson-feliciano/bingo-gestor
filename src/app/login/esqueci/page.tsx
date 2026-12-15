"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Logo } from "@/components/logo";
import { cx } from "@/components/ui";
import { criarClienteNavegador } from "@/lib/supabase/client";

function FormEsqueci() {
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [erro, setErro] = useState<string | null>(
    params.get("erro") === "link"
      ? "O link expirou ou foi aberto em outro aparelho. Peça um novo e abra no mesmo celular ou computador."
      : null,
  );

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    const t = email.trim().toLowerCase();
    if (!t.includes("@")) {
      return setErro("Quem entra com nome de usuário não recebe e-mail. Peça uma senha nova ao administrador principal.");
    }
    setEnviando(true);
    const { error } = await criarClienteNavegador().auth.resetPasswordForEmail(t, {
      redirectTo: `${window.location.origin}/auth/confirmar?proximo=/gestor/conta/nova-senha`,
    });
    setEnviando(false);
    if (error && /rate|limit|seconds/i.test(error.message)) {
      return setErro("Muitos pedidos seguidos. Espere alguns minutos e tente de novo.");
    }
    // Por segurança, a resposta é a mesma exista ou não a conta.
    setEnviado(true);
  }

  if (enviado) {
    return (
      <div className="flex flex-col gap-3">
        <p className="font-semibold">Se esse e-mail tiver conta, chega uma mensagem com um link em alguns minutos.</p>
        <p className="text-sm text-apagado">
          Abra o link no mesmo aparelho em que fez o pedido. Confira também a caixa de spam.
        </p>
        <Link href="/login" className={`${cx.botaoSecundario} mt-2`}>
          Voltar para entrar
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={enviar} className="flex flex-col gap-4">
      <p className="text-sm text-apagado">
        Informe o e-mail da sua conta e enviamos um link para criar uma senha nova. Quem entra com nome de usuário
        pede a senha nova ao administrador principal.
      </p>
      <label className="flex flex-col gap-1">
        <span className={cx.rotulo}>E-mail</span>
        <input
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={cx.campo}
        />
      </label>
      {erro && <p className={cx.erro}>{erro}</p>}
      <button disabled={enviando} className={`${cx.botao} mt-2 w-full`}>
        {enviando ? "Enviando…" : "Enviar link"}
      </button>
      <Link
        href="/login"
        className="self-center py-2 text-sm font-semibold text-apagado underline underline-offset-4 hover:text-tinta"
      >
        Voltar para entrar
      </Link>
    </form>
  );
}

export default function PaginaEsqueci() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-8 p-6">
      <Logo />
      <div className={`${cx.painel} flex flex-col gap-6 p-6`}>
        <h1 className="text-2xl font-extrabold tracking-tight">Esqueci minha senha</h1>
        <Suspense>
          <FormEsqueci />
        </Suspense>
      </div>
    </main>
  );
}
