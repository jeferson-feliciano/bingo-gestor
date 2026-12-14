"use client";

import { useActionState } from "react";
import { Grupo, Opcao } from "@/components/campos";
import { IconeFormato } from "@/components/icone-formato";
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
    <form action={acao} className="flex flex-col gap-7">
      {evento && <input type="hidden" name="id" value={evento.id} />}

      <div className="grid gap-5 sm:grid-cols-[1fr_auto]">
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
        titulo="Formato da cartela"
        ajuda={travado ? "Já existem cartelas cadastradas, então o formato não muda mais." : undefined}
      >
        {travado && <input type="hidden" name="formato" value={evento!.formato} />}
        <div className="grid gap-2.5 sm:grid-cols-2">
          <Opcao
            tipo="radio"
            nome={travado ? undefined : "formato"}
            valor="75"
            marcado={(evento?.formato ?? "75") === "75"}
            desativado={travado}
            titulo="Bingo 75"
            descricao="5 colunas B-I-N-G-O, centro livre"
            icone={<IconeFormato formato="75" />}
          />
          <Opcao
            tipo="radio"
            nome={travado ? undefined : "formato"}
            valor="90"
            marcado={evento?.formato === "90"}
            desativado={travado}
            titulo="Bingo 90"
            descricao="3 linhas com 5 números cada"
            icone={<IconeFormato formato="90" />}
          />
        </div>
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

      <button disabled={enviando} className={`${cx.botao} w-full sm:w-auto sm:self-start`}>
        {enviando ? "Salvando…" : evento ? "Salvar alterações" : "Criar evento"}
      </button>
    </form>
  );
}
