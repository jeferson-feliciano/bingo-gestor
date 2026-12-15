"use client";

import { useState } from "react";
import { cx } from "@/components/ui";
import { criarClienteNavegador } from "@/lib/supabase/client";

export function TrocarSenha({ email }: { email: string }) {
  const [atual, setAtual] = useState("");
  const [nova, setNova] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function trocar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    setOk(null);
    if (nova.length < 8) return setErro("A nova senha precisa ter pelo menos 8 caracteres.");
    if (nova !== confirmacao) return setErro("A confirmação não é igual à nova senha.");
    if (nova === atual) return setErro("A nova senha precisa ser diferente da atual.");

    setEnviando(true);
    const supabase = criarClienteNavegador();
    // Confere a senha atual antes de trocar.
    const { error: erroAtual } = await supabase.auth.signInWithPassword({ email, password: atual });
    if (erroAtual) {
      setEnviando(false);
      return setErro("A senha atual está incorreta.");
    }
    const { error } = await supabase.auth.updateUser({ password: nova });
    setEnviando(false);
    if (error) {
      return setErro(
        /weak|short|characters/i.test(error.message)
          ? "Essa senha é fraca demais. Use uma mais longa, com letras e números."
          : "Não foi possível trocar a senha. Tente de novo.",
      );
    }
    setAtual("");
    setNova("");
    setConfirmacao("");
    setOk("Senha trocada. Use a nova senha da próxima vez que entrar.");
  }

  return (
    <form onSubmit={trocar} className="flex flex-col gap-4">
      <label className="flex flex-col gap-2">
        <span className={cx.rotulo}>Senha atual</span>
        <input
          type="password"
          required
          autoComplete="current-password"
          value={atual}
          onChange={(e) => setAtual(e.target.value)}
          className={cx.campo}
        />
      </label>
      <label className="flex flex-col gap-2">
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
      <label className="flex flex-col gap-2">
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
      {ok && <p className={cx.sucesso}>{ok}</p>}
      <button disabled={enviando} className={`${cx.botao} w-full sm:w-auto sm:self-start`}>
        {enviando ? "Trocando…" : "Trocar senha"}
      </button>
    </form>
  );
}
