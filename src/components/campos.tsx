import type { ReactNode } from "react";

/** Opção marcável em forma de bloco (rádio ou checkbox), com título e descrição. */
export function Opcao({
  tipo,
  nome,
  valor,
  marcado,
  desativado,
  titulo,
  descricao,
  icone,
}: {
  tipo: "radio" | "checkbox";
  nome?: string;
  valor?: string;
  marcado?: boolean;
  desativado?: boolean;
  titulo: string;
  descricao?: string;
  icone?: ReactNode;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-campo border-[1.5px] border-traco bg-papel p-4 transition-colors has-checked:border-tinta has-checked:bg-nevoa/50 has-disabled:cursor-not-allowed has-disabled:opacity-60">
      <input
        type={tipo}
        name={nome}
        value={valor}
        defaultChecked={marcado}
        disabled={desativado}
        className="mt-0.5 h-5 w-5 shrink-0 accent-tinta"
      />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{titulo}</span>
        {descricao && <span className="mt-0.5 block text-sm text-apagado">{descricao}</span>}
      </span>
      {icone && <span className="mt-1 shrink-0">{icone}</span>}
    </label>
  );
}

/** Grupo com título, para fieldsets de formulário. */
export function Grupo({ titulo, ajuda, children }: { titulo: string; ajuda?: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-2.5">
      <legend className="mb-2.5 text-sm font-semibold">{titulo}</legend>
      {children}
      {ajuda && <p className="text-sm text-apagado">{ajuda}</p>}
    </fieldset>
  );
}
