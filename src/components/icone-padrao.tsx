import { comoFormato, type FormatoEntrada, type Layout, type Padrao } from "@/lib/engine";

function destacada(formato: Layout, padrao: Padrao, r: number, c: number) {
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
}

/** Miniatura da cartela com as células dos padrões destacadas (um exemplo de cada). */
export function IconePadrao({ formato: entrada, padroes }: { formato: FormatoEntrada; padroes: readonly Padrao[] }) {
  const formato = comoFormato(entrada).layout;
  const linhas = formato === "75" ? 5 : 3;
  const colunas = formato === "75" ? 5 : 9;

  return (
    <span
      className="grid gap-[2px]"
      style={{ gridTemplateColumns: `repeat(${colunas}, ${formato === "75" ? 7 : 5}px)` }}
      aria-hidden
    >
      {Array.from({ length: linhas * colunas }, (_, k) => {
        const r = Math.floor(k / colunas);
        const c = k % colunas;
        const ativa = padroes.some((p) => destacada(formato, p, r, c));
        return <span key={k} className={`aspect-square rounded-full ${ativa ? "bg-letra-b" : "bg-traco"}`} />;
      })}
    </span>
  );
}
