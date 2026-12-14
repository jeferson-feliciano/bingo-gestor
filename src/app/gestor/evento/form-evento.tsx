"use client";

import { useActionState } from "react";
import { cx } from "@/components/ui";
import { atualizarEvento, criarEvento } from "../actions";

interface Evento {
  id: string;
  nome: string;
  data: string | null;
  formato: "75" | "90";
  formato_travado: boolean;
  cartela_digital: boolean;
  aviso_marcacao: boolean;
}

export function FormEvento({ evento }: { evento?: Evento }) {
  const [estado, acao, enviando] = useActionState(evento ? atualizarEvento : criarEvento, undefined);
  const travado = evento?.formato_travado ?? false;

  return (
    <form action={acao} className="flex flex-col gap-5">
      {evento && <input type="hidden" name="id" value={evento.id} />}

      <label className="flex flex-col gap-1">
        <span className={cx.rotulo}>Nome do evento</span>
        <input
          name="nome"
          required
          defaultValue={evento?.nome}
          placeholder="Ex.: Bingo da Festa Junina"
          className={cx.campo}
        />
      </label>

      <label className="flex flex-col gap-1">
        <span className={cx.rotulo}>Data</span>
        <input type="date" name="data" defaultValue={evento?.data ?? ""} className={cx.campo} />
      </label>

      <fieldset className="flex flex-col gap-2">
        <legend className={cx.rotulo}>Formato da cartela</legend>
        {travado && (
          <>
            <input type="hidden" name="formato" value={evento!.formato} />
            <p className="text-xs text-slate-500">
              Travado: já existem cartelas cadastradas neste formato.
            </p>
          </>
        )}
        <div className="grid gap-2 sm:grid-cols-2">
          {(
            [
              ["75", "Bingo 75", "Grade 5×5, colunas B-I-N-G-O, centro livre"],
              ["90", "Bingo 90", "3 linhas × 9 colunas, 15 números"],
            ] as const
          ).map(([valor, titulo, desc]) => (
            <label
              key={valor}
              className="flex cursor-pointer gap-3 rounded-xl border border-slate-300 p-3 has-checked:border-slate-900 has-checked:bg-slate-50 has-disabled:cursor-not-allowed has-disabled:opacity-60"
            >
              <input
                type="radio"
                name={travado ? undefined : "formato"}
                value={valor}
                required={!travado}
                disabled={travado}
                defaultChecked={(evento?.formato ?? "75") === valor}
                className="mt-1"
              />
              <span>
                <span className="block font-semibold">{titulo}</span>
                <span className="block text-sm text-slate-500">{desc}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-3">
        <legend className={cx.rotulo}>Opções</legend>
        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            name="cartela_digital"
            defaultChecked={evento?.cartela_digital ?? true}
            className="mt-1 h-4 w-4"
          />
          <span>
            <span className="block font-medium">Oferecer cartela no celular</span>
            <span className="block text-sm text-slate-500">
              Após cadastrar a cartela, mostra um QR code para o participante acompanhar no celular.
            </span>
          </span>
        </label>
        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            name="aviso_marcacao"
            defaultChecked={evento?.aviso_marcacao ?? true}
            className="mt-1 h-4 w-4"
          />
          <span>
            <span className="block font-medium">Avisar marcação esquecida</span>
            <span className="block text-sm text-slate-500">
              No celular, destaca o número que saiu e não foi marcado, assim que sair o próximo.
            </span>
          </span>
        </label>
      </fieldset>

      {estado?.erro && <p className={cx.erro}>{estado.erro}</p>}
      {estado?.ok && <p className={cx.sucesso}>{estado.ok}</p>}

      <button disabled={enviando} className={cx.botao}>
        {enviando ? "Salvando..." : evento ? "Salvar alterações" : "Criar evento"}
      </button>
    </form>
  );
}
