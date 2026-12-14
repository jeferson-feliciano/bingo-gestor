# Bingo Gestor

Sistema web para gerenciar bingos **presenciais**: o globo e as cartelas são físicos; o sistema
conhece todas as cartelas (fotografadas na entrada), acompanha o sorteio em tempo real, detecta e
valida ganhadores, controla prêmios e exibe o jogo numa TV.

Especificação completa: [`docs/PROMPT.md`](docs/PROMPT.md).

## Stack

Next.js (App Router, TypeScript) · Tailwind · Supabase (Postgres, Auth, Storage, Realtime, RLS) ·
API do Claude (leitura das fotos das cartelas) · Vitest.

## Rodando localmente

1. Crie um projeto no [Supabase](https://supabase.com).
2. Aplique a migration `supabase/migrations/20261214000000_init.sql`
   (SQL Editor do Supabase, ou `supabase db push` com a CLI).
3. Em **Authentication → Users**, crie o usuário do gestor (e-mail e senha).
4. Copie `.env.example` para `.env.local` e preencha as chaves.
5. Instale e rode:

```bash
npm install
npm run dev
```

O primeiro acesso do gestor cria a organização dele automaticamente, como **admin**.

### Como usar (até aqui)

1. Entre em `/login` e crie um evento (formato 75 ou 90).
2. Crie uma rodada (tipo de jogo, prêmios, regras) e clique em **Iniciar rodada**.
3. Abra a **tela da TV** (botão no evento) no monitor ou TV.
4. No painel de sorteio, digite cada número que sair do globo e confirme. A TV atualiza na hora.

> Leitura das fotos: defina `ANTHROPIC_API_KEY` (Claude Console) nas variáveis de ambiente.
> Sem ela, o cadastro de cartelas funciona com digitação manual.

> Tempo real: o app usa canais de *Broadcast* do Supabase Realtime. Eles funcionam com a configuração
> padrão do projeto. Não ative "somente canais privados" nas configurações do Realtime.

## Scripts

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm test` | Testes do motor de regras |
| `npm run typecheck` | Checagem de tipos |
| `npm run lint` | Lint |
| `npm run build` | Build de produção |

## Estrutura

```
src/lib/engine/      Motor de regras puro (formatos, padrões, ranking, bingo, dormido, empate)
src/lib/supabase/    Clientes Supabase (navegador, servidor, admin)
src/app/             Telas (login, gestor; próximas: TV, participante)
supabase/migrations  Schema, regras no banco e RLS
docs/PROMPT.md       Especificação do produto
```

## Progresso

Veja [`docs/PROGRESSO.md`](docs/PROGRESSO.md).
