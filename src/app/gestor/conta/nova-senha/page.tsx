"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { cx } from "@/components/ui";
import { criarClienteNavegador } from "@/lib/supabase/client";

/** Depois do link do e-mail: a pessoa já está logada e só escolhe a senha nova. */
export default function PaginaNovaSenha() {
  const router = useRouter();
  const [nova, setNova] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    if (nova.length < 8) return setErro("A nova senha precisa ter pelo menos 8 caracteres.");
    if (nova !== confirmacao) return setErro("A confirmação não é igual à nova senha.");
    setEnviando(true);
    const { error } = await criarClienteNavegador().auth.updateUser({ password: nova });
    setEnviando(false);
    if (error) {
      return setErro(
        /weak|short|characters/i.test(error.message)
          ? "Essa senha é fraca demais. Use uma mais longa, com letras e números."
          : /different|same/i.test(error.message)
            ? "A nova senha precisa ser diferente da antiga."
            : "Não foi possível salvar. Peça um link novo em Esqueci minha senha.",
      );
    }
    router.replace("/gestor");
    router.refresh();
  }

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center p-6">
      <form onSubmit={salvar} className={`${cx.painel} flex flex-col gap-4 p-6`}>
        <h1 className="text-2xl font-extrabold tracking-tight">Criar senha nova</h1>
        <label className="flex flex-col gap-1">
          <span className={cx.rotulo}>Nova senha</span>
          <input
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            placeholder="Mínimo de 8 caracteres"
            value={nova}
            onChange={(e) => setNova(e.target.value)}
            className={cx.campo}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className={cx.rotulo}>Repita a nova senha</span>
          <input
            type="password"
            required
            autoComplete="new-password"
            value={confirmacao}
            onChange={(e) => setConfirmacao(e.target.value)}
            className={cx.campo}
          />
        </label>
        {erro && <p className={cx.erro}>{erro}</p>}
        <button disabled={enviando} className={`${cx.botao} mt-2 w-full`}>
          {enviando ? "Salvando…" : "Salvar e entrar"}
        </button>
      </form>
    </main>
  );
}
