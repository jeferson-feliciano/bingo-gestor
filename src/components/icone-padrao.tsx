import type { Formato, Padrao } from "@/lib/engine";

/** Miniatura da cartela com as células do padrão destacadas. */
export function IconePadrao({ formato, padrao }: { formato: Formato; padrao: Padrao }) {
  const linhas = formato === "75" ? 5 : 3;
  const colunas = formato === "75" ? 5 : 9;

  const destacada = (r: number, c: number) => {
    switch (padrao) {
      case "linha":
        return r === (formato === "75" ? 1 : 0);
      case "coluna":
        return c === 3;
      case "diagonal":
        return r === c;
      case "cantos":
        return (r === 0 || r === 4) && (c === 0 || c === 4);
      case "duas_linhas":
        return r === 0 || r === 2;
      case "cartela_cheia":
        return true;
    }
  };

  return (
    <span
      className="grid gap-[2px]"
      style={{ gridTemplateColumns: `repeat(${colunas}, ${formato === "75" ? 7 : 5}px)` }}
      aria-hidden
    >
      {Array.from({ length: linhas * colunas }, (_, k) => {
        const r = Math.floor(k / colunas);
        const c = k % colunas;
        return (
          <span
            key={k}
            className={`aspect-square rounded-full ${destacada(r, c) ? "bg-letra-b" : "bg-traco"}`}
          />
        );
      })}
    </span>
  );
}
