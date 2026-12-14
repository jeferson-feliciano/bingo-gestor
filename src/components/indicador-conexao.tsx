import type { StatusConexao } from "@/lib/realtime/use-canal-evento";

const ESTILO: Record<StatusConexao, { cor: string; texto: string }> = {
  online: { cor: "bg-letra-n", texto: "Ao vivo" },
  conectando: { cor: "bg-letra-g", texto: "Conectando" },
  reconectando: { cor: "bg-letra-i", texto: "Reconectando" },
};

export function IndicadorConexao({ status, escuro = false }: { status: StatusConexao; escuro?: boolean }) {
  const { cor, texto } = ESTILO[status];
  return (
    <span
      className={`inline-flex items-center gap-2 text-sm font-medium ${escuro ? "text-white/70" : "text-apagado"}`}
      role="status"
    >
      <span className={`h-2.5 w-2.5 rounded-full ${cor} ${status !== "online" ? "animate-pulse" : ""}`} />
      {texto}
    </span>
  );
}
