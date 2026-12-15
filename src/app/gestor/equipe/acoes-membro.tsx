"use client";

import { useState, useTransition } from "react";
import { Modal } from "@/components/modal";
import { cx } from "@/components/ui";
import { alterarPapel, redefinirSenhaMembro, removerMembro } from "./actions";

export function AcoesMembro({
  userId,
  papel,
  eu,
  podeExcluir,
}: {
  userId: string;
  papel: "admin" | "auxiliar";
  eu: boolean;
  podeExcluir: boolean;
}) {
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [senhaAberta, setSenhaAberta] = useState(false);
  const [senha, setSenha] = useState("");
  const [erroSenha, setErroSenha] = useState<string | null>(null);

  const definirSenha = (e: React.FormEvent) => {
    e.preventDefault();
    iniciar(async () => {
      setErroSenha(null);
      const r = await redefinirSenhaMembro(userId, senha);
      if (r?.erro) return setErroSenha(r.erro);
      setSenhaAberta(false);
      setSenha("");
      setOk(r?.ok ?? null);
    });
  };

  const trocar = (novo: "admin" | "auxiliar") =>
    iniciar(async () => {
      setErro(null);
      const r = await alterarPapel(userId, novo);
      if (r?.erro) setErro(r.erro);
    });

  const remover = () => {
    if (!window.confirm("Excluir esta pessoa da equipe? O acesso dela ao sistema é apagado.")) return;
    iniciar(async () => {
      setErro(null);
      const r = await removerMembro(userId);
      if (r?.erro) setErro(r.erro);
    });
  };

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <select
          value={papel}
          disabled={pendente}
          onChange={(e) => trocar(e.target.value as "admin" | "auxiliar")}
          className="min-h-11 rounded-campo border-[1.5px] border-traco bg-papel px-3 text-sm font-semibold"
          aria-label="Papel"
        >
          <option value="admin">Gestor</option>
          <option value="auxiliar">Ajudante</option>
        </select>
        {podeExcluir && !eu && (
          <button
            type="button"
            onClick={() => {
              setOk(null);
              setErroSenha(null);
              setSenhaAberta(true);
            }}
            disabled={pendente}
            className={cx.botaoSecundario}
          >
            Nova senha
          </button>
        )}
        {podeExcluir && !eu && (
          <button type="button" onClick={remover} disabled={pendente} className={cx.botaoPerigo}>
            Excluir
          </button>
        )}
      </div>
      {erro && <p className={cx.erro}>{erro}</p>}
      {ok && <p className="text-right text-sm font-semibold text-letra-n">{ok}</p>}
      {senhaAberta && (
        <Modal titulo="Definir senha nova">
          <form onSubmit={definirSenha} className="flex flex-col gap-4">
            <div>
              <p className="text-xl font-extrabold tracking-tight">Definir senha nova</p>
              <p className="mt-1 text-sm text-apagado">
                Para quem esqueceu a senha. A senha antiga para de funcionar na hora.
              </p>
            </div>
            <label className="flex flex-col gap-2">
              <span className={cx.rotulo}>Nova senha</span>
              <input
                type="text"
                required
                minLength={8}
                autoComplete="off"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                placeholder="Mínimo de 8 caracteres"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                className={cx.campo}
              />
            </label>
            {erroSenha && <p className={cx.erro}>{erroSenha}</p>}
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => setSenhaAberta(false)} className={cx.botaoSecundario}>
                Cancelar
              </button>
              <button disabled={pendente} className={cx.botao}>
                {pendente ? "Salvando…" : "Definir senha"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
