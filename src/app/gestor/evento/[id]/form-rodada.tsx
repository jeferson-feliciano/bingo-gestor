"use client";

import { useActionState, useState } from "react";
import { cx } from "@/components/ui";
import { FORMATOS, ROTULO_PADRAO, type Formato } from "@/lib/engine";
import { ROTULO_DORMIDO, ROTULO_EMPATE } from "@/lib/rotulos";
import { criarRodada, type EstadoForm } from "../../actions";

export function FormRodada({ eventId, formato }: { eventId: string; formato: Formato }) {
  const [qtd, setQtd] = useState(1);
  const [versao, setVersao] = useState(0);
  const [estado, acao, enviando] = useActionState(async (anterior: EstadoForm, form: FormData) => {
    const r = await criarRodada(anterior, form);
    if (r?.ok) {
      // Após criar, limpa o formulário.
      setQtd(1);
      setVersao((v) => v + 1);
    }
    return r;
  }, undefined);

  return (
    <form key={versao} action={acao} className="flex flex-col gap-5">
      <input type="hidden" name="event_id" value={eventId} />

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1">
          <span className={cx.rotulo}>Tipo de jogo</span>
          <select name="padrao" required className={cx.campo} defaultValue="linha">
            {FORMATOS[formato].padroes.map((p) => (
              <option key={p} value={p}>
                {ROTULO_PADRAO[p]}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className={cx.rotulo}>Quantidade de prêmios</span>
          <input
            type="number"
            name="qtd_premios"
            min={1}
            max={50}
            required
            value={qtd}
            onChange={(e) => setQtd(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
            className={cx.campo}
          />
          <span className="text-xs text-slate-500">A rodada segue até sair o último ganhador.</span>
        </label>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className={cx.rotulo}>Prêmios (opcional)</legend>
        {Array.from({ length: qtd }, (_, i) => (
          <label key={i} className="flex items-center gap-2">
            <span className="w-8 shrink-0 text-sm font-bold text-slate-500">{i + 1}º</span>
            <input
              name={`premio_${i + 1}`}
              placeholder="Ex.: Cesta de café da manhã"
              maxLength={120}
              className={cx.campo}
            />
          </label>
        ))}
      </fieldset>

      <label className="flex items-start gap-3">
        <input type="checkbox" name="repetir_ganhador" className="mt-1 h-4 w-4" />
        <span>
          <span className="block font-medium">Permitir que a mesma cartela ganhe de novo</span>
          <span className="block text-sm text-slate-500">
            Só com outra linha, coluna etc. ainda não premiada.
          </span>
        </span>
      </label>

      <fieldset className="flex flex-col gap-2">
        <legend className={cx.rotulo}>Bingo dormido (pediu depois do número seguinte)</legend>
        {(Object.keys(ROTULO_DORMIDO) as (keyof typeof ROTULO_DORMIDO)[]).map((m, i) => (
          <label key={m} className="flex items-center gap-3">
            <input type="radio" name="modo_dormido" value={m} defaultChecked={i === 0} />
            <span>{ROTULO_DORMIDO[m]}</span>
          </label>
        ))}
        <span className="text-xs text-slate-500">
          No primeiro modo, o sistema avisa você quando um bingo ficar dormido, e você decide.
        </span>
      </fieldset>

      {qtd > 1 ? (
        <fieldset className="flex flex-col gap-2">
          <legend className={cx.rotulo}>Empate (desempate pela maior pedra)</legend>
          {(Object.keys(ROTULO_EMPATE) as (keyof typeof ROTULO_EMPATE)[]).map((m, i) => (
            <label key={m} className="flex items-center gap-3">
              <input type="radio" name="modo_empate" value={m} defaultChecked={i === 0} />
              <span>{ROTULO_EMPATE[m]}</span>
            </label>
          ))}
        </fieldset>
      ) : (
        <input type="hidden" name="modo_empate" value="volta_ao_jogo" />
      )}

      {estado?.erro && <p className={cx.erro}>{estado.erro}</p>}
      {estado?.ok && <p className={cx.sucesso}>{estado.ok}</p>}

      <button disabled={enviando} className={cx.botao}>
        {enviando ? "Criando..." : "Criar rodada"}
      </button>
    </form>
  );
}
