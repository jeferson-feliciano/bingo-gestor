"use client";

import { useActionState, useState } from "react";
import { Grupo, Opcao } from "@/components/campos";
import { cx } from "@/components/ui";
import type { EstadoForm } from "../actions";
import { adicionarMembro } from "./actions";

export function FormMembro() {
  const [versao, setVersao] = useState(0);
  const [estado, acao, enviando] = useActionState(async (anterior: EstadoForm, form: FormData) => {
    const r = await adicionarMembro(anterior, form);
    if (r?.ok) setVersao((v) => v + 1);
    return r;
  }, undefined);

  return (
    <form key={versao} action={acao} className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <label className="flex flex-col gap-2">
          <span className={cx.rotulo}>Usuário ou e-mail</span>
          <input
            name="acesso"
            type="text"
            required
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder="Ex.: maria.silva"
            className={cx.campo}
          />
          <span className="text-xs text-apagado">Sem e-mail? Crie um usuário: letras sem acento, números e ponto.</span>
        </label>
        <label className="flex flex-col gap-2">
          <span className={cx.rotulo}>Senha inicial</span>
          <input
            name="senha"
            type="text"
            required
            minLength={8}
            autoComplete="new-password"
            placeholder="Mínimo de 8 caracteres"
            className={cx.campo}
          />
        </label>
      </div>
      <Grupo titulo="Papel">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <Opcao
            tipo="radio"
            nome="papel"
            valor="auxiliar"
            marcado
            titulo="Ajudante"
            descricao="Cadastra cartelas e participantes. Não sorteia nem confere bingo."
          />
          <Opcao
            tipo="radio"
            nome="papel"
            valor="admin"
            titulo="Gestor"
            descricao="Faz tudo: eventos, rodadas, sorteio, prêmios e equipe."
          />
        </div>
      </Grupo>
      {estado?.erro && <p className={cx.erro}>{estado.erro}</p>}
      {estado?.ok && <p className={cx.sucesso}>{estado.ok}</p>}
      <button disabled={enviando} className={`${cx.botao} w-full sm:w-auto sm:self-start`}>
        {enviando ? "Adicionando…" : "Adicionar à equipe"}
      </button>
    </form>
  );
}
