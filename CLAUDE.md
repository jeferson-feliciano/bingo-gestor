# Bingo Gestor — instruções para o Claude

- Especificação do produto: `docs/PROMPT.md`. Progresso e decisões: `docs/PROGRESSO.md` (atualize ao fim de cada etapa).
- Interface 100% em português do Brasil.
- Regras de jogo ficam SOMENTE em `src/lib/engine` (puro, sem banco). Toda regra nova vem com teste.
- O cliente nunca decide ganhador: operações críticas rodam no servidor e chamam o motor.
- Antes de commitar: `npm test && npm run typecheck && npm run lint && npm run build`.
- Next.js 16: `middleware` virou `proxy` (src/proxy.ts); leia `node_modules/next/dist/docs/` antes de usar APIs novas.

@AGENTS.md
