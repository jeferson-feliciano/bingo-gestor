"use client";

import { comoFormato, LAYOUTS, LETRAS_BINGO, type FormatoEntrada, type Grade, type ProblemaGrade } from "@/lib/engine";
import { HEX_LETRA, type Letra } from "@/lib/cores";

interface Props {
  formato: FormatoEntrada;
  grade: Grade;
  problemas: ProblemaGrade[];
  onChange: (grade: Grade) => void;
}

/** Grade editável da cartela, com as células suspeitas destacadas. */
export function EditorGrade({ formato: entrada, grade, problemas, onChange }: Props) {
  const formato = comoFormato(entrada);
  const { linhas, colunas } = LAYOUTS[formato.layout];
  const cinco = formato.layout === "75";

  const problemaEm = (r: number, c: number) => problemas.find((p) => p.linha === r && p.coluna === c);

  const alterar = (r: number, c: number, texto: string) => {
    const limpo = texto.replace(/\D/g, "").slice(0, 2);
    const nova = grade.map((l) => [...l]);
    nova[r][c] = limpo === "" ? null : Number(limpo);
    onChange(nova);
  };

  return (
    <div className="numeros overflow-x-auto">
      <div
        className="grid min-w-fit gap-1.5"
        style={{ gridTemplateColumns: `repeat(${colunas}, minmax(${cinco ? 52 : 34}px, 1fr))` }}
      >
        {cinco &&
          LETRAS_BINGO.map((l) => (
            <span
              key={l}
              className="pb-1 text-center text-lg font-extrabold"
              style={{ color: HEX_LETRA[l.toLowerCase() as Letra] }}
            >
              {l}
            </span>
          ))}
        {Array.from({ length: linhas }, (_, r) =>
          Array.from({ length: colunas }, (_, c) => {
            const livre = cinco && formato.centroLivre && r === 2 && c === 2;
            if (livre) {
              return (
                <span
                  key={`${r}-${c}`}
                  className="flex aspect-square items-center justify-center rounded-campo bg-nevoa text-xs font-semibold text-apagado"
                >
                  Livre
                </span>
              );
            }
            const problema = problemaEm(r, c);
            const valor = grade[r]?.[c];
            return (
              <input
                key={`${r}-${c}`}
                value={valor ?? ""}
                onChange={(e) => alterar(r, c, e.target.value)}
                inputMode="numeric"
                maxLength={2}
                aria-label={`Linha ${r + 1}, coluna ${c + 1}`}
                title={problema?.mensagem}
                className={`aspect-square w-full min-w-0 rounded-campo border-[1.5px] text-center font-bold focus:outline-none ${
                  cinco ? "text-xl" : "text-base"
                } ${
                  problema
                    ? "border-letra-i bg-letra-i/8 text-letra-i focus:border-letra-i"
                    : valor == null
                      ? "border-dashed border-traco bg-papel focus:border-letra-b"
                      : "border-traco bg-papel focus:border-letra-b"
                }`}
              />
            );
          }),
        )}
      </div>
    </div>
  );
}
