"use client";

import { useState, useTransition } from "react";
import { cx } from "@/components/ui";
import { alterarPapel, removerMembro } from "./actions";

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
          <button type="button" onClick={remover} disabled={pendente} className={cx.botaoPerigo}>
            Excluir
          </button>
        )}
      </div>
      {erro && <p className={cx.erro}>{erro}</p>}
    </div>
  );
}
