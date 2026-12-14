import { comoFormato, LETRAS_BINGO, type FormatoEntrada } from "@/lib/engine";
import { corDoNumero, HEX_LETRA, type Letra } from "@/lib/cores";

function linhasDoPainel(entrada: FormatoEntrada): { letra?: Letra; numeros: number[] }[] {
  const f = comoFormato(entrada);
  if (f.layout === "75") {
    const t = f.maximo / 5;
    return LETRAS_BINGO.map((letra, i) => ({
      letra: letra.toLowerCase() as Letra,
      numeros: Array.from({ length: t }, (_, j) => i * t + j + 1),
    }));
  }
  return Array.from({ length: 9 }, (_, i) => ({
    numeros: Array.from({ length: 10 }, (_, j) => i * 10 + j + 1),
  }));
}

interface Props {
  formato: FormatoEntrada;
  sorteios: readonly number[];
  /** "tv" = fundo escuro e números grandes; "compacto" = painel do gestor. */
  variante?: "tv" | "compacto";
}

/** Painel com todos os números; os sorteados ganham a cor da letra e o último fica destacado. */
export function PainelNumeros({ formato, sorteios, variante = "compacto" }: Props) {
  const sorteados = new Set(sorteios);
  const ultimo = sorteios.at(-1);
  const tv = variante === "tv";

  return (
    <div className={`numeros flex flex-col ${tv ? "gap-[0.6vh]" : "gap-1.5"}`}>
      {linhasDoPainel(formato).map((linha, i) => (
        <div key={i} className={`flex items-center ${tv ? "gap-[0.5vw]" : "gap-1"}`}>
          {linha.letra && (
            <span
              className={`text-center font-extrabold ${tv ? "w-[3.2vw] text-[2.6vw]" : "w-5 text-sm"}`}
              style={{ color: HEX_LETRA[linha.letra] }}
            >
              {linha.letra.toUpperCase()}
            </span>
          )}
          {linha.numeros.map((n) => {
            const aceso = sorteados.has(n);
            const eUltimo = n === ultimo;
            return (
              <span
                key={n}
                className={[
                  "flex aspect-square min-w-0 flex-1 items-center justify-center rounded-full font-bold transition-colors",
                  tv ? "text-[1.7vw]" : "text-[10px] sm:text-xs",
                  aceso ? "text-white" : tv ? "bg-white/8 text-white/35" : "bg-nevoa text-apagado/70",
                  eUltimo ? (tv ? "ring-[0.3vw] ring-white" : "ring-2 ring-tinta ring-offset-1") : "",
                ].join(" ")}
                style={aceso ? { backgroundColor: corDoNumero(formato, n) } : undefined}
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
