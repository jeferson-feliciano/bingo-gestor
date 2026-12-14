import { comoFormato, letraDoNumero, type FormatoEntrada } from "@/lib/engine";
import { corDoNumero } from "@/lib/cores";

interface Props {
  formato: FormatoEntrada;
  numero: number;
  /** Diâmetro em px. */
  tamanho?: number;
  animar?: boolean;
  className?: string;
}

/** Bola de bingo na cor da letra do número. */
export function Bola({ formato, numero, tamanho = 44, animar = false, className = "" }: Props) {
  const comLetra = comoFormato(formato).layout === "75";
  return (
    <span
      className={`numeros inline-flex shrink-0 flex-col items-center justify-center rounded-full font-extrabold leading-none text-white ${
        animar ? "animar-bola" : ""
      } ${className}`}
      style={{
        width: tamanho,
        height: tamanho,
        backgroundColor: corDoNumero(formato, numero),
        boxShadow: `inset 0 -${Math.round(tamanho / 14)}px 0 rgba(0,0,0,0.14)`,
      }}
      aria-label={comLetra ? `${letraDoNumero(formato, numero)} ${numero}` : String(numero)}
    >
      {comLetra && (
        <span style={{ fontSize: tamanho * 0.22 }} className="opacity-85">
          {letraDoNumero(formato, numero)}
        </span>
      )}
      <span style={{ fontSize: tamanho * (comLetra ? 0.42 : 0.46) }}>{numero}</span>
    </span>
  );
}
