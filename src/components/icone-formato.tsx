import { comoFormato, type FormatoEntrada } from "@/lib/engine";

/** Miniatura da cartela: grade 5×5 (centro livre) ou 3×9 (com vazios). */
export function IconeFormato({ formato: entrada, ativo = true }: { formato: FormatoEntrada; ativo?: boolean }) {
  const { layout: formato, centroLivre } = comoFormato(entrada);
  const linhas = formato === "75" ? 5 : 3;
  const colunas = formato === "75" ? 5 : 9;
  // Padrão fixo de células vazias para o 90 (5 números por linha).
  const vazio90 = [
    [1, 3, 5, 7],
    [0, 2, 4, 6],
    [1, 2, 5, 8],
  ];
  return (
    <span
      className="grid shrink-0 gap-[2px]"
      style={{ gridTemplateColumns: `repeat(${colunas}, 5px)` }}
      aria-hidden
    >
      {Array.from({ length: linhas * colunas }, (_, k) => {
        const r = Math.floor(k / colunas);
        const c = k % colunas;
        const livre = formato === "75" ? centroLivre && r === 2 && c === 2 : vazio90[r].includes(c);
        return (
          <span
            key={k}
            className={`h-[5px] w-[5px] rounded-[1.5px] ${
              livre ? "bg-transparent ring-1 ring-inset ring-traco" : ativo ? "bg-tinta" : "bg-apagado/40"
            }`}
          />
        );
      })}
    </span>
  );
}
