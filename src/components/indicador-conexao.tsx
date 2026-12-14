import type { StatusConexao } from "@/lib/realtime/use-canal-evento";

const ESTILO: Record<StatusConexao, { cor: string; texto: string }> = {
  online: { cor: "bg-emerald-500", texto: "Ao vivo" },
  conectando: { cor: "bg-amber-400", texto: "Conectando..." },
  reconectando: { cor: "bg-red-500", texto: "Reconectando..." },
};

export function IndicadorConexao({ status, escuro = false }: { status: StatusConexao; escuro?: boolean }) {
  const { cor, texto } = ESTILO[status];
  return (
    <span
      className={`inline-flex items-center gap-2 text-sm ${escuro ? "text-slate-300" : "text-slate-600"}`}
      role="status"
    >
      <span className={`h-2.5 w-2.5 rounded-full ${cor} ${status !== "online" ? "animate-pulse" : ""}`} />
      {texto}
    </span>
  );
}
