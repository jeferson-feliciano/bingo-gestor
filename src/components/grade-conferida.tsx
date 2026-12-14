import { HEX_LETRA, letraDaCor, type Letra } from "@/lib/cores";
import { comoFormato, LETRAS_BINGO, type FormatoEntrada, type Grade } from "@/lib/engine";

/** Cartela com os números já sorteados pintados e a linha/coluna vencedora contornada. */
export function GradeConferida({
  formato: entrada,
  grade,
  sorteados,
  destaque = [],
}: {
  formato: FormatoEntrada;
  grade: Grade;
  sorteados: ReadonlySet<number>;
  destaque?: readonly (readonly [number, number])[];
}) {
  const formato = comoFormato(entrada);
  const cinco = formato.layout === "75";
  const colunas = grade[0]?.length ?? 5;
  const emDestaque = new Set(destaque.map(([r, c]) => `${r}-${c}`));

  return (
    <div className="numeros grid gap-1" style={{ gridTemplateColumns: `repeat(${colunas}, minmax(0, 1fr))` }}>
      {cinco &&
        LETRAS_BINGO.map((l) => (
          <span key={l} className="text-center text-sm font-extrabold" style={{ color: HEX_LETRA[l.toLowerCase() as Letra] }}>
            {l}
          </span>
        ))}
      {grade.map((linha, r) =>
        linha.map((n, c) => {
          const chave = `${r}-${c}`;
          const realce = emDestaque.has(chave) ? "ring-[3px] ring-tinta ring-offset-1" : "";
          if (n === null) {
            const livre = cinco && formato.centroLivre && r === 2 && c === 2;
            return (
              <span
                key={chave}
                className={`flex aspect-square items-center justify-center rounded-full text-[9px] font-bold ${
                  livre ? "bg-tinta text-white" : "bg-nevoa/50"
                } ${realce}`}
              >
                {livre ? "LIVRE" : ""}
              </span>
            );
          }
          const saiu = sorteados.has(n);
          return (
            <span
              key={chave}
              className={`flex aspect-square items-center justify-center rounded-full font-bold ${
                cinco ? "text-base" : "text-xs"
              } ${saiu ? "text-white" : "bg-nevoa text-apagado/70"} ${realce}`}
              style={saiu ? { backgroundColor: HEX_LETRA[letraDaCor(formato, n)] } : undefined}
            >
              {n}
            </span>
          );
        }),
      )}
    </div>
  );
}
