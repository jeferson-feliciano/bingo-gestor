# Progresso por etapa

Referência: seção 10 de [`PROMPT.md`](PROMPT.md).

## ✅ Etapa 1: Base
- Next.js 16 + TypeScript + Tailwind; Supabase (`@supabase/ssr`) com clientes de navegador, servidor e admin
- `src/proxy.ts`: renova a sessão e protege `/gestor`
- Login do gestor (`/login`) e painel inicial (`/gestor`), que cria a organização no primeiro acesso
- Migration com todas as tabelas, já multi-organização (`organization_id` + RLS):
  - formato do evento trava na 1ª cartela (trigger)
  - número fora da faixa e número repetido na rodada são bloqueados no banco
  - série e grade duplicadas bloqueadas por evento
  - tokens de participante/TV com 256 bits
  - bucket privado `cartelas` para as fotos
- Migration testada num Postgres 16 local com stubs de `auth`/`storage`

## ✅ Etapa 2: Motor de regras (`src/lib/engine`)
- Formatos 75 e 90, validação de grade (faixas, repetidos, centro livre, 5 por linha)
- Padrões e instâncias (linha, coluna, diagonal, cantos, duas linhas, cartela cheia)
- Detecção de fechamentos, ranking "perto de ganhar", números esquecidos
- Verificação de cartela: bingo, dormido (com "validar mesmo assim"), repetição de ganhador,
  instâncias consumidas, rodada encerrada
- Alertas do gestor (bingo detectado / dormido), agrupamento de empates
- Desempate por pedra e aplicação nos modos "volta ao jogo" e "leva o próximo"
- Gerador de cartelas válidas (seeds e testes)
- **44 testes** passando

## ⏭️ Próximas
3. Evento e rodadas (CRUD + configurações)
4. Sorteio + TV em tempo real
5. Cadastro de cartelas por foto
6. Gestão do jogo (ranking, alertas, conferência, prêmios, empate)
7. Participante (QR, marcação, BINGO)
8. Relatório + acabamento + deploy

### Decisões tomadas na implementação
- Empate no modo "volta ao jogo": a instância usada pelo perdedor é **consumida**. Ele segue no jogo,
  mas precisa fechar outra linha, coluna etc.
- Quando há mais de uma instância válida na mesma cartela, vale a que fechou primeiro.
- Participante e TV não acessam o banco diretamente: rotas de servidor validam o token. O tempo real
  para eles será via Supabase Realtime Broadcast.
