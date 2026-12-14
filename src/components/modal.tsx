import type { ReactNode } from "react";

/** Janela sobreposta simples (sobe de baixo no celular). */
export function Modal({ titulo, children, largura = "max-w-md" }: { titulo: string; children: ReactNode; largura?: string }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-tinta/55 p-3 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={titulo}
    >
      <div className={`w-full ${largura} rounded-painel bg-papel p-5 sm:p-6`}>{children}</div>
    </div>
  );
}
