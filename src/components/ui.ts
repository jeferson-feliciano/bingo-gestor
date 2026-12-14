/** Classes compartilhadas (Tailwind) — ver docs/DESIGN.md. */
const baseBotao =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-campo px-5 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45";

export const cx = {
  botao: `${baseBotao} bg-tinta text-white hover:bg-[#2c3160]`,
  botaoAzul: `${baseBotao} bg-letra-b text-white hover:bg-[#2559d9]`,
  botaoVivo: `${baseBotao} bg-letra-n text-white hover:bg-[#0e8f71]`,
  botaoSecundario: `${baseBotao} border-[1.5px] border-traco bg-papel text-tinta hover:border-apagado/50`,
  botaoPerigo:
    "inline-flex min-h-11 items-center justify-center rounded-campo px-4 text-sm font-semibold text-letra-i transition-colors hover:bg-letra-i/10 disabled:opacity-45",
  campo:
    "min-h-12 w-full rounded-campo border-[1.5px] border-traco bg-papel px-4 text-base text-tinta placeholder:text-apagado/60 focus:border-letra-b focus:outline-none",
  rotulo: "text-sm font-semibold text-tinta",
  ajuda: "text-sm text-apagado",
  painel: "rounded-painel border-[1.5px] border-traco bg-papel",
  erro: "rounded-campo bg-letra-i/10 px-4 py-3 text-sm font-medium text-letra-i",
  sucesso: "rounded-campo bg-letra-n/10 px-4 py-3 text-sm font-medium text-letra-n",
  titulo: "text-[28px] font-extrabold leading-tight tracking-tight",
  voltar: "inline-flex min-h-10 items-center text-sm font-medium text-apagado hover:text-tinta",
};

