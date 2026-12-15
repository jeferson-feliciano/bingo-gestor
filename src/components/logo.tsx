import { HEX_LETRA, type Letra } from "@/lib/cores";

const LETRAS: Letra[] = ["b", "i", "n", "g", "o"];

/** Marca: cinco bolinhas B-I-N-G-O + nome. */
export function Logo({
  tamanho = "normal",
  nomeSoEmTelaGrande = false,
}: {
  tamanho?: "normal" | "grande";
  nomeSoEmTelaGrande?: boolean;
}) {
  const grande = tamanho === "grande";
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="inline-flex -space-x-1" aria-hidden>
        {LETRAS.map((l) => (
          <span
            key={l}
            className={`flex items-center justify-center rounded-full font-extrabold text-white ring-2 ring-papel ${
              grande ? "h-9 w-9 text-base" : "h-6 w-6 text-[11px]"
            }`}
            style={{ backgroundColor: HEX_LETRA[l] }}
          >
            {l.toUpperCase()}
          </span>
        ))}
      </span>
      <span
        className={`whitespace-nowrap font-extrabold tracking-tight ${grande ? "text-2xl" : "text-lg"} ${
          nomeSoEmTelaGrande ? "hidden sm:inline" : ""
        }`}
      >
        Bingo Gestor
      </span>
    </span>
  );
}
