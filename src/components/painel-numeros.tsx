import { LETRAS_BINGO, type Formato } from "@/lib/engine";

function linhasDoPainel(formato: Formato): { rotulo?: string; numeros: number[] }[] {
  if (formato === "75") {
    return LETRAS_BINGO.map((letra, i) => ({
      rotulo: letra,
      numeros: Array.from({ length: 15 }, (_, j) => i * 15 + j + 1),
    }));
  }
  return Array.from({ length: 9 }, (_, i) => ({
    numeros: Array.from({ length: 10 }, (_, j) => i * 10 + j + 1),
  }));
}

interface Props {
  formato: Formato;
  sorteios: readonly number[];
  /** "tv" = fundo escuro e números grandes; "compacto" = painel do gestor. */
  variante?: "tv" | "compacto";
}

/** Painel com todos os números do formato; os sorteados ficam acesos e o último pulsa. */
export function PainelNumeros({ formato, sorteios, variante = "compacto" }: Props) {
  const sorteados = new Set(sorteios);
  const ultimo = sorteios.at(-1);
  const tv = variante === "tv";

  return (
    <div className={tv ? "flex flex-col gap-[0.6vh]" : "flex flex-col gap-1"}>
      {linhasDoPainel(formato).map((linha, i) => (
        <div key={i} className={tv ? "flex items-center gap-[0.5vw]" : "flex items-center gap-1"}>
          {linha.rotulo && (
            <span
              className={
                tv
                  ? "w-[3.2vw] text-center text-[2.6vw] font-black text-amber-400"
                  : "w-6 text-center text-sm font-black text-slate-500"
              }
            >
              {linha.rotulo}
            </span>
          )}
          {linha.numeros.map((n) => {
            const aceso = sorteados.has(n);
            const eUltimo = n === ultimo;
            return (
              <span
                key={n}
                className={[
                  "flex flex-1 items-center justify-center rounded-md font-bold tabular-nums transition-colors",
                  tv ? "aspect-square text-[1.7vw]" : "aspect-square min-w-0 text-[11px] sm:text-xs",
                  aceso
                    ? eUltimo
                      ? "animate-pulse bg-amber-400 text-slate-950"
                      : tv
                        ? "bg-emerald-500 text-white"
                        : "bg-emerald-600 text-white"
                    : tv
                      ? "bg-slate-800 text-slate-500"
                      : "bg-slate-200 text-slate-400",
                ].join(" ")}
              >
                {n}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
}
