"use client";

import { useActionState, useState } from "react";
import { Grupo, Opcao } from "@/components/campos";
import { IconePadrao } from "@/components/icone-padrao";
import { cx } from "@/components/ui";
import { padroesDoFormato, ROTULO_PADRAO, rotuloPadroes, type FormatoEntrada, type Padrao } from "@/lib/engine";
import { ROTULO_DORMIDO, ROTULO_EMPATE } from "@/lib/rotulos";
import { criarRodada, type EstadoForm } from "../../actions";

const DESCRICAO_DORMIDO = {
  ate_proximo_numero: "Quem não pedir antes do número seguinte perde. Você recebe um aviso e decide.",
  qualquer_momento: "O bingo pode ser pedido a qualquer momento até a rodada acabar.",
} as const;

export function FormRodada({ eventId, formato }: { eventId: string; formato: FormatoEntrada }) {
  const [qtd, setQtd] = useState(1);
  const [versao, setVersao] = useState(0);
  const [padroes, setPadroes] = useState<Padrao[]>(["linha"]);

  // Cartela cheia não combina com os outros (eles sempre fechariam antes).
  const alternar = (p: Padrao) =>
    setPadroes((atual) => {
      if (atual.includes(p)) return atual.length > 1 ? atual.filter((x) => x !== p) : atual;
      if (p === "cartela_cheia") return ["cartela_cheia"];
      const sem: Padrao[] = atual.filter((x) => x !== "cartela_cheia");
      return padroesDoFormato(formato).filter((x) => x === p || sem.includes(x));
    });
  const [estado, acao, enviando] = useActionState(async (anterior: EstadoForm, form: FormData) => {
    const r = await criarRodada(anterior, form);
    if (r?.ok) {
      // Após criar, limpa o formulário.
      setQtd(1);
      setPadroes(["linha"]);
      setVersao((v) => v + 1);
    }
    return r;
  }, undefined);

  return (
    <form key={versao} action={acao} className="flex flex-col gap-7">
      <input type="hidden" name="event_id" value={eventId} />

      <Grupo
        titulo="Tipo de jogo"
        ajuda={
          padroes.length > 1
            ? `Ganha quem fechar primeiro: ${rotuloPadroes(padroes).toLowerCase()}.`
            : "Marque mais de um para valer o que fechar primeiro."
        }
      >
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {padroesDoFormato(formato).map((p) => {
            const marcado = padroes.includes(p);
            return (
              <label
                key={p}
                className="flex cursor-pointer flex-col items-start gap-3 rounded-campo border-[1.5px] border-traco bg-papel p-4 transition-colors has-checked:border-letra-b has-checked:bg-letra-b/5"
              >
                <span className="flex w-full items-start justify-between gap-2">
                  <IconePadrao formato={formato} padroes={[p]} />
                  <input
                    type="checkbox"
                    name="padroes"
                    value={p}
                    checked={marcado}
                    onChange={() => alternar(p)}
                    className="h-5 w-5 accent-letra-b"
                  />
                </span>
                <span className="font-semibold">{ROTULO_PADRAO[p]}</span>
              </label>
            );
          })}
        </div>
      </Grupo>

      <Grupo titulo="Prêmios" ajuda="A rodada continua até sair o último ganhador. Descrever o prêmio é opcional.">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setQtd((q) => Math.max(1, q - 1))}
            disabled={qtd <= 1}
            className={`${cx.botaoSecundario} w-12 px-0 text-xl`}
            aria-label="Menos um prêmio"
          >
            −
          </button>
          <input
            type="number"
            name="qtd_premios"
            min={1}
            max={50}
            required
            value={qtd}
            onChange={(e) => setQtd(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
            className="numeros min-h-12 w-20 rounded-campo border-[1.5px] border-traco bg-papel text-center text-lg font-bold focus:border-letra-b focus:outline-none"
            aria-label="Quantidade de prêmios"
          />
          <button
            type="button"
            onClick={() => setQtd((q) => Math.min(50, q + 1))}
            className={`${cx.botaoSecundario} w-12 px-0 text-xl`}
            aria-label="Mais um prêmio"
          >
            +
          </button>
          <span className="text-apagado">{qtd === 1 ? "prêmio" : "prêmios"}</span>
        </div>
        <div className="mt-1 flex flex-col gap-2">
          {Array.from({ length: qtd }, (_, i) => (
            <label key={i} className="flex items-center gap-3">
              <span className="numeros w-8 shrink-0 text-right font-bold text-apagado">{i + 1}º</span>
              <input
                name={`premio_${i + 1}`}
                placeholder={i === 0 ? "Cesta de café da manhã" : "Descrição do prêmio"}
                maxLength={120}
                className={cx.campo}
              />
            </label>
          ))}
        </div>
      </Grupo>

      <Grupo titulo="Ganhar de novo">
        <Opcao
          tipo="checkbox"
          nome="repetir_ganhador"
          titulo="A mesma cartela pode ganhar outro prêmio"
          descricao="Só com outra linha, coluna ou diagonal que ainda não foi premiada."
        />
      </Grupo>

      <Grupo titulo="Bingo pedido atrasado">
        {(Object.keys(ROTULO_DORMIDO) as (keyof typeof ROTULO_DORMIDO)[]).map((m, i) => (
          <Opcao
            key={m}
            tipo="radio"
            nome="modo_dormido"
            valor={m}
            marcado={i === 0}
            titulo={ROTULO_DORMIDO[m]}
            descricao={DESCRICAO_DORMIDO[m]}
          />
        ))}
      </Grupo>

      {qtd > 1 ? (
        <Grupo titulo="Empate" ajuda="O desempate é sempre pela maior pedra tirada do globo.">
          {(Object.keys(ROTULO_EMPATE) as (keyof typeof ROTULO_EMPATE)[]).map((m, i) => (
            <Opcao key={m} tipo="radio" nome="modo_empate" valor={m} marcado={i === 0} titulo={ROTULO_EMPATE[m]} />
          ))}
        </Grupo>
      ) : (
        <input type="hidden" name="modo_empate" value="volta_ao_jogo" />
      )}

      {estado?.erro && <p className={cx.erro}>{estado.erro}</p>}
      {estado?.ok && <p className={cx.sucesso}>{estado.ok}</p>}

      <button disabled={enviando} className={`${cx.botao} w-full sm:w-auto sm:self-start`}>
        {enviando ? "Criando…" : "Criar rodada"}
      </button>
    </form>
  );
}
