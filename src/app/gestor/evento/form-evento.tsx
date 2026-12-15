"use client";

import { useActionState, useState } from "react";
import { Grupo, Opcao } from "@/components/campos";
import { IconeFormato } from "@/components/icone-formato";
import { cx } from "@/components/ui";
import { detalheFormato, MAXIMO_MAX, MAXIMO_MIN, validarFormato, type Formato, type Layout } from "@/lib/engine";
import { atualizarEvento, criarEvento } from "../actions";

interface Evento {
  id: string;
  nome: string;
  data: string | null;
  formato: Formato;
  formato_travado: boolean;
  cartela_digital: boolean;
  aviso_marcacao: boolean;
}

const SUGESTOES = [60, 75];

export function FormEvento({ evento }: { evento?: Evento }) {
  const [estado, acao, enviando] = useActionState(evento ? atualizarEvento : criarEvento, undefined);
  const travado = evento?.formato_travado ?? false;

  const [layout, setLayout] = useState<Layout>(evento?.formato.layout ?? "75");
  const [maximoTexto, setMaximoTexto] = useState(String(evento?.formato.maximo ?? 75));
  const [centroLivre, setCentroLivre] = useState(evento?.formato.centroLivre ?? true);

  const formato: Formato =
    layout === "90"
      ? { layout: "90", maximo: 90, centroLivre: false }
      : { layout: "75", maximo: Number(maximoTexto), centroLivre };
  const erroFormato = validarFormato(formato);

  return (
    <form action={acao} className="flex flex-col gap-7">
      {evento && <input type="hidden" name="id" value={evento.id} />}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-[minmax(0,1fr)_auto]">
        <label className="flex flex-col gap-2">
          <span className={cx.rotulo}>Nome do evento</span>
          <input
            name="nome"
            required
            defaultValue={evento?.nome}
            placeholder="Bingo da Festa Junina"
            className={cx.campo}
          />
        </label>
        <label className="flex flex-col gap-2">
          <span className={cx.rotulo}>Data</span>
          <input type="date" name="data" defaultValue={evento?.data ?? ""} className={cx.campo} />
        </label>
      </div>

      <Grupo
        titulo="Cartela usada no bingo"
        ajuda={
          travado
            ? "Já existem cartelas cadastradas, então o formato não muda mais."
            : "Confira numa cartela comprada: quantas colunas ela tem e até qual número vai."
        }
      >
        {/* Valores enviados (inclusive quando os campos visíveis estão travados). */}
        <input type="hidden" name="formato" value={formato.layout} />
        <input type="hidden" name="numero_maximo" value={formato.maximo} />
        <input type="hidden" name="centro_livre" value={formato.centroLivre ? "on" : ""} />

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {(
            [
              ["75", "5 colunas B-I-N-G-O", "Grade 5×5, números por coluna"],
              ["90", "3 linhas (bingo 90)", "3 linhas com 5 números, de 1 a 90"],
            ] as const
          ).map(([valor, titulo, desc]) => (
            <label
              key={valor}
              className="flex cursor-pointer items-start gap-3 rounded-campo border-[1.5px] border-traco bg-papel p-4 transition-colors has-checked:border-tinta has-checked:bg-nevoa/50 has-disabled:cursor-not-allowed has-disabled:opacity-60"
            >
              <input
                type="radio"
                checked={layout === valor}
                onChange={() => setLayout(valor)}
                disabled={travado}
                className="mt-0.5 h-5 w-5 shrink-0 accent-tinta"
              />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{titulo}</span>
                <span className="mt-0.5 block text-sm text-apagado">{desc}</span>
              </span>
              <span className="mt-1 shrink-0">
                <IconeFormato formato={valor === "75" ? { ...formato, layout: "75", maximo: 75 } : "90"} />
              </span>
            </label>
          ))}
        </div>

        {layout === "75" && (
          <div className="mt-2 flex flex-col gap-4 rounded-campo bg-nevoa/70 p-4">
            <div className="flex flex-col gap-2">
              <label htmlFor="maximo" className={cx.rotulo}>
                Os números vão de 1 até
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  id="maximo"
                  type="number"
                  inputMode="numeric"
                  min={MAXIMO_MIN}
                  max={MAXIMO_MAX}
                  step={5}
                  value={maximoTexto}
                  onChange={(e) => setMaximoTexto(e.target.value)}
                  disabled={travado}
                  className="numeros min-h-12 w-24 rounded-campo border-[1.5px] border-traco bg-papel text-center text-lg font-bold focus:border-letra-b focus:outline-none disabled:opacity-60"
                />
                {SUGESTOES.map((n) => (
                  <button
                    key={n}
                    type="button"
                    disabled={travado}
                    onClick={() => setMaximoTexto(String(n))}
                    className={`numeros min-h-10 rounded-full px-4 text-sm font-semibold transition-colors disabled:opacity-60 ${
                      Number(maximoTexto) === n
                        ? "bg-tinta text-white"
                        : "bg-papel text-tinta ring-1 ring-traco hover:ring-apagado/50"
                    }`}
                  >
                    1 a {n}
                  </button>
                ))}
              </div>
              <p className={`text-sm ${erroFormato ? "font-medium text-letra-i" : "text-apagado"}`}>
                {erroFormato ?? detalheFormato(formato)}
              </p>
            </div>

            <label className="flex items-start gap-3">
              <input
                type="checkbox"
                checked={centroLivre}
                onChange={(e) => setCentroLivre(e.target.checked)}
                disabled={travado}
                className="mt-0.5 h-5 w-5 shrink-0 accent-tinta"
              />
              <span>
                <span className="block font-semibold">Centro livre</span>
                <span className="block text-sm text-apagado">
                  Desmarque se a cartela tem número no quadrado do meio.
                </span>
              </span>
            </label>
          </div>
        )}
      </Grupo>

      <Grupo titulo="No dia do bingo">
        <Opcao
          tipo="checkbox"
          nome="cartela_digital"
          marcado={evento?.cartela_digital ?? true}
          titulo="Cartela no celular"
          descricao="Depois de cadastrar a cartela, aparece um QR code para o participante acompanhar pelo celular."
        />
        <Opcao
          tipo="checkbox"
          nome="aviso_marcacao"
          marcado={evento?.aviso_marcacao ?? true}
          titulo="Aviso de número esquecido"
          descricao="No celular, o número que saiu e não foi marcado ganha um destaque assim que sair o próximo."
        />
      </Grupo>

      {estado?.erro && <p className={cx.erro}>{estado.erro}</p>}
      {estado?.ok && <p className={cx.sucesso}>{estado.ok}</p>}

      <button
        disabled={enviando || Boolean(erroFormato)}
        className={`${cx.botao} w-full sm:w-auto sm:self-start`}
      >
        {enviando ? "Salvando…" : evento ? "Salvar alterações" : "Criar evento"}
      </button>
    </form>
  );
}
