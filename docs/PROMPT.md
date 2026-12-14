# Prompt de desenvolvimento — Bingo Gestor (V1)

> Cole este prompt no Claude Code na raiz de um repositório vazio (`bingo-gestor`).
> Ele descreve o produto inteiro, as regras de jogo, o modelo de dados, a stack e a ordem de entrega.

---

## 1. Contexto

Você vai construir o **Bingo Gestor**, um sistema web para gerenciar bingos **presenciais**. O bingo é híbrido:

- **Parte manual:** o globo com as pedras é físico. As cartelas são de papel, já impressas e compradas prontas, e podem ou não ter número de série. A maioria dos participantes marca no papel.
- **Parte digital:** o gestor registra cada número sorteado no sistema. O sistema conhece todas as cartelas, porque foram fotografadas na entrada. Com isso, ele acompanha tudo em tempo real, detecta ganhadores, valida bingos, controla prêmios e exibe o jogo numa TV.

O sistema é, antes de tudo, uma **ferramenta de gestão**. A cartela digital no celular do participante é um recurso **opcional**.

**Escopo da V1:** um único organizador e um evento por vez. Mas **toda a estrutura de dados e de permissões já deve ser multi-organização** (multi-tenant), para que o sistema vire plataforma depois sem refatoração.

Toda a interface fica em **português do Brasil**.

---

## 2. Stack

- **Next.js** (App Router, TypeScript estrito) + **Tailwind CSS**
- **Supabase**: Postgres, Auth, Storage (fotos das cartelas), Realtime (sincronização entre telas) e Row Level Security
- **API do Claude (visão)** para ler as fotos das cartelas, via `@anthropic-ai/sdk`, chamada **somente no servidor**. Modelo configurável por variável de ambiente (`ANTHROPIC_MODEL`, padrão `claude-sonnet-5-5`)
- Hospedagem: **Vercel**
- Testes: **Vitest** para o motor de regras; Playwright opcional para fluxos principais
- QR code: biblioteca `qrcode` (geração no cliente ou servidor)

Variáveis de ambiente (crie `.env.example`): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`, `NEXT_PUBLIC_APP_URL`.

---

## 3. Perfis de acesso

| Perfil | Como acessa | O que faz |
|---|---|---|
| **Gestor (admin)** | Login (e-mail/senha, Supabase Auth) | Tudo: cria evento e rodadas, sorteia, cadastra cartelas, valida bingos, registra prêmios, vê relatórios |
| **Auxiliar** | Login | Cadastra cartelas (foto + nome). Não sorteia nem valida |
| **Participante** | Link com token (via QR code), **sem login** | Vê e marca as próprias cartelas, aperta "BINGO!" |
| **Tela de TV** | Link de exibição com token, sem login | Só leitura, em tela cheia |

Tokens de participante e de TV devem ser longos, aleatórios e impossíveis de adivinhar (≥ 128 bits), e revogáveis pelo gestor.

Dados pessoais: guardar **apenas o nome** do participante (LGPD: mínimo necessário).

---

## 4. Formatos de cartela

O gestor escolhe o formato **ao criar o evento**. O formato **trava** assim que a primeira cartela é cadastrada.

### 4.1 Bingo 75 (5×5, colunas B-I-N-G-O)
- B: 1–15 · I: 16–30 · N: 31–45 · G: 46–60 · O: 61–75
- Centro (linha 3, coluna N) é **livre** e conta sempre como marcado
- 24 números por cartela, sem repetição

**Padrões disponíveis:** `linha` (qualquer uma das 5), `coluna` (qualquer uma das 5), `diagonal` (qualquer uma das 2), `cantos` (os 4 cantos), `cartela_cheia`.

### 4.2 Bingo 90 (3 linhas × 9 colunas)
- Coluna 1: 1–9 · coluna 2: 10–19 · … · coluna 9: 80–90
- Cada linha tem exatamente 5 números (4 células vazias); 15 números por cartela

**Padrões disponíveis:** `linha` (qualquer uma das 3), `duas_linhas`, `cartela_cheia`. **Não existe** coluna nem diagonal.

Cada padrão é composto de **instâncias** (ex.: "linha 2", "diagonal principal"). Isso é importante para a regra de repetição de ganhador (seção 6).

---

## 5. Estrutura: evento → rodadas

### 5.1 Configurações do evento
- Nome, data
- Formato: 75 ou 90 (trava após a primeira cartela)
- **Cartela digital no celular:** sim/não. Se "não", o fluxo de cadastro pula o QR code
- **Aviso de marcação esquecida** na tela do participante: sim/não

### 5.2 Configurações de cada rodada
| Campo | Opções | Padrão |
|---|---|---|
| Tipo de jogo (padrão) | Os disponíveis para o formato | — |
| Quantidade de prêmios | 1 a N | 1 |
| Descrição dos prêmios | Texto livre por posição (1º, 2º…), **opcional** | vazio |
| Repetir ganhador | Não / Sim (com outra instância do padrão) | Não |
| Bingo dormido | "Vale até o próximo número" / "Vale a qualquer momento" | Vale até o próximo número |
| Empate | Perdedor do desempate **volta ao jogo** / **leva o próximo prêmio** | Volta ao jogo |

Os números sorteados **zeram a cada rodada**; as cartelas continuam as mesmas durante todo o evento.

Estados da rodada: `rascunho` → `em_andamento` → `encerrada`. A rodada encerra automaticamente quando todos os prêmios forem atribuídos. O gestor também pode encerrar manualmente.

---

## 6. Regras de jogo (motor de regras)

Implemente todas as regras num módulo **puro e testável**, sem acesso a banco: `src/lib/engine/`. Ele recebe cartelas, números sorteados (em ordem) e configuração da rodada, e devolve estados. **Cubra esse módulo com testes unitários extensos.**

### 6.1 Fonte da verdade
Ganhadores, ranking e validações usam **sempre os números sorteados**, nunca as marcações feitas pelo participante no celular.

### 6.2 Detecção automática
A cada número sorteado, o servidor recalcula todas as cartelas da rodada e registra quais **instâncias de padrão** foram completadas e em qual sorteio (índice do número que fechou).

### 6.3 Bingo dormido
- O número que completou a instância abre a "janela" do bingo.
- Modo **"Vale até o próximo número"**: se ninguém reclamar o bingo antes do próximo número ser registrado, a instância fica **dormida** (não vale mais).
  - Mesmo assim, o gestor recebe um **alerta discreto** (só no painel dele): "Cartela com bingo não reclamado: Nome / Série X". O gestor pode anunciar ("pessoal, confiram") e tem um botão **"Validar mesmo assim"** (decisão manual, fica registrada como exceção).
- Modo **"Vale a qualquer momento"**: a instância completada continua válida até ser reclamada ou a rodada acabar.

### 6.4 Reclamação de bingo (3 origens)
1. **Botão "BINGO!"** na tela do participante
2. **Conferência manual** pelo gestor (busca por nome ou nº de série)
3. **Alerta automático** do sistema, quando o gestor confirma a partir dele

Em todos os casos o servidor valida e o **gestor confirma** o ganhador. Só então o prêmio é atribuído e a TV anuncia.

### 6.5 Empate
- Há empate quando duas ou mais cartelas reclamam bingo válido **fechado pelo mesmo número**, disputando a mesma posição de prêmio.
- O sistema abre a **tela de desempate** no painel do gestor (e opcionalmente na TV: "Empate! Desempate no globo").
- O desempate é físico: cada um tira uma pedra e **a maior vence**. O gestor pode:
  - (a) tocar diretamente no vencedor, ou
  - (b) digitar a pedra de cada empatado, e o sistema aponta o maior (pedra repetida → nova rodada de pedras).
- Resultado conforme a configuração da rodada:
  - **Volta ao jogo:** o perdedor não recebe prêmio e a instância do padrão usada no empate é **consumida**. Ele continua concorrendo com outras instâncias (se a rodada permitir mais prêmios).
  - **Leva o próximo prêmio:** os perdedores recebem as próximas posições, em ordem decrescente de pedra, enquanto houver prêmios.

### 6.6 Repetição de ganhador
- **Não:** uma cartela que já ganhou na rodada não pode ganhar de novo nela.
- **Sim:** pode ganhar de novo, mas só com uma **instância diferente** e ainda não premiada (ex.: ganhou com linha 1, pode ganhar com linha 4). Em `cartela_cheia` isso é naturalmente impossível.

### 6.7 Ranking ("quem está perto de ganhar")
Para cada cartela: quantos números marcados e **quantos faltam para a instância mais próxima** do padrão selecionado. Ordenar por "faltam" (asc) e depois por marcados (desc). O painel tem um **filtro de padrão**, que por padrão é o da rodada, mas o gestor pode simular outro.

### 6.8 Validação do registro do sorteio
- Número fora da faixa do formato → bloqueado
- Número já sorteado na rodada → bloqueado (restrição única no banco também)
- **Desfazer último número:** remove o último sorteio (com registro em auditoria) e recalcula tudo, inclusive bingos detectados por aquele número

---

## 7. Telas

Todas responsivas e **mobile-first**, exceto a TV, que é desktop/tela cheia. Botões grandes, alto contraste.

### 7.1 Gestor: painel de sorteio (`/gestor/evento/[id]/rodada/[id]`)
- **Teclado numérico grande** para digitar o número, com **confirmação** antes de enviar (ex.: "Confirmar 42?")
- Botão **Desfazer último**
- Histórico dos números na ordem em que saíram
- Cabeçalho com padrão da rodada, prêmio da vez e prêmios restantes
- **Central de alertas** (tempo real): bingos detectados, bingos reclamados pelo botão, bingos dormidos, empates
- Acesso rápido a **Conferir cartela** (busca por nome / série → mostra a grade com sorteados destacados + veredito)

### 7.2 Gestor: ranking (`.../ranking`)
- Tabela: participante, série, marcados, faltam, instância mais próxima
- Destaque visual para "falta 1"
- Filtro de padrão (6.7)

### 7.3 Gestor/Auxiliar: cadastro de cartelas (`/gestor/evento/[id]/cartelas/nova`)
Fluxo otimizado para velocidade (fila de pessoas na entrada):

1. **Tirar foto** (`<input type="file" accept="image/*" capture="environment">`), comprimir no cliente (~1600px, JPEG) e subir para o Supabase Storage
2. O servidor envia a imagem ao Claude com **saída estruturada (JSON)**: `{ serial: string | null, grid: (number | null)[][], confianca_por_celula?: number[][] }`
3. O servidor **valida** a grade contra o formato (faixas por coluna, quantidade, repetição, centro livre no 75, 5 por linha no 90)
4. A tela mostra a **grade editável** já preenchida, com células suspeitas destacadas (fora da faixa, repetidas, baixa confiança). O gestor **confere e corrige**. É obrigatório confirmar antes de salvar.
5. **Nome do participante:** autocomplete com participantes já cadastrados (uma pessoa pode ter várias cartelas) ou criar novo
6. **Número de série:** pré-preenchido pela leitura, editável, opcional. O sistema sempre cria também um código interno da cartela
7. **Duplicidade:** bloquear série repetida ou grade idêntica já cadastrada (com aviso claro)
8. Salvar → se cartela digital estiver ativa, mostrar o **QR code do participante** em tela grande. O botão "Pular" serve para quem não quer usar o celular.
9. Botão **"Próxima cartela"** volta para o passo 1

**Alternativas:** digitação manual da grade (se a foto falhar) e **refazer foto**.

Vários auxiliares podem cadastrar ao mesmo tempo.

### 7.4 Gestor: participantes
- Lista com busca, cartelas de cada um
- **Reabrir QR code** (para quem fechou o navegador ou trocou de celular)
- Revogar/gerar novo token

### 7.5 Gestor: configuração de evento e rodadas
- CRUD de evento e rodadas (seção 5), iniciar/encerrar rodada
- Cadastro opcional dos prêmios por posição

### 7.6 Gestor: relatório do evento
- Por rodada: padrão, prêmio (posição + descrição), ganhador, série, instância vencedora, número que fechou, ordem do sorteio, empates e como foram resolvidos, exceções ("validado mesmo assim")
- Exportar **CSV** e versão para **impressão**

### 7.7 Participante (`/p/[token]`)
- Uma única página com **todas as cartelas** da pessoa, uma embaixo da outra (se recebeu outra cartela depois, ela aparece sozinha, sem novo QR)
- Último número sorteado em destaque + padrão e prêmio da vez
- **Marcação manual:** tocar marca, tocar de novo desmarca. As marcações ficam salvas no dispositivo (localStorage, com try/catch) e opcionalmente no servidor
- **Aviso de marcação esquecida** (se ativo no evento): quando sai o número N+1, todo número já sorteado até N que está na cartela e não foi marcado ganha um **círculo de destaque** com "Você esqueceu de marcar esse"
- **Botão "BINGO!":** o servidor valida usando os números sorteados e as regras da rodada (incluindo dormido e repetição):
  - Válido → "Bingo enviado! Aguarde a conferência do gestor" + alerta no painel do gestor
  - Inválido → "Ainda não foi bingo"
  - Limitar toques repetidos (rate limit)
- Reconexão automática se a internet cair

### 7.8 TV de acompanhamento (`/tv/[token]`)
- **Último número gigante** (com letra B-I-N-G-O no formato 75), animação de entrada
- Os **4–5 números anteriores** menores
- **Painel com todos os números** (1–75 ou 1–90), com os sorteados acesos
- Padrão da rodada + prêmio da vez ("Valendo o 3º prêmio: Cesta de café da manhã") + regra de dormido visível
- Anúncio de ganhador ("BINGO! Nome") e tela de empate
- Opcional: "3 cartelas a 1 número do bingo!", configurável, **sem nomes**
- Botão de tela cheia; sem interação além disso

---

## 8. Modelo de dados (Supabase / Postgres)

Todas as tabelas de domínio têm `organization_id` e RLS por pertencimento à organização.

- `organizations` (id, nome, created_at)
- `organization_members` (organization_id, user_id, role: `admin` | `auxiliar`)
- `events` (id, organization_id, nome, data, formato: `75` | `90`, formato_travado bool, cartela_digital bool, aviso_marcacao bool, tv_token, status)
- `participants` (id, organization_id, event_id, nome, access_token, token_revogado bool)
- `cards` (id, organization_id, event_id, participant_id, codigo_interno, serial nullable, grid jsonb, foto_path, leitura_bruta jsonb, created_by) — unique (event_id, serial) quando serial não nulo
- `rounds` (id, organization_id, event_id, ordem, padrao, qtd_premios, repetir_ganhador bool, modo_dormido, modo_empate, status, started_at, ended_at)
- `prizes` (id, round_id, posicao, descricao nullable, winner_card_id nullable, awarded_at)
- `draws` (id, round_id, numero, ordem, created_by, created_at, desfeito bool) — unique (round_id, numero) entre não desfeitos
- `pattern_completions` (id, round_id, card_id, instancia, draw_ordem_fechamento, status: `ativa` | `reclamada` | `dormida` | `consumida` | `premiada`)
- `claims` (id, round_id, card_id, instancia, origem: `botao` | `gestor` | `alerta`, status: `pendente` | `confirmada` | `rejeitada`, created_at)
- `tiebreaks` (id, round_id, prize_posicao, card_ids, pedras jsonb, vencedor_card_id, resolvido_por)
- `audit_log` (id, organization_id, actor, acao, payload jsonb, created_at): desfazer número, validar mesmo assim, revogar token etc.

Operações críticas (registrar número, desfazer, confirmar ganhador, resolver empate) acontecem **no servidor** (route handlers / server actions ou funções RPC), em **transação**, chamando o motor de regras. O cliente nunca decide ganhador.

Participante e TV acessam via rotas de servidor que validam o token. Não exponha as tabelas diretamente a eles.

---

## 9. Tempo real

- Use Supabase Realtime (canal por rodada) para propagar: novo número, número desfeito, mudança de prêmio da vez, ganhador anunciado, empate, alertas do gestor.
- **Ao reconectar**, toda tela busca o estado completo da rodada no servidor (não confiar só nos eventos perdidos).
- Indicador discreto de conexão (online/reconectando) em todas as telas.
- Meta: número digitado pelo gestor aparece na TV e nos celulares em menos de 1 segundo.

---

## 10. Ordem de entrega (marcos)

Trabalhe em etapas, com commits claros ao fim de cada uma. Ao terminar cada marco, rode lint, typecheck e testes.

1. **Base:** projeto Next.js + Supabase, migrations, RLS, auth do gestor/auxiliar, seed com uma organização, um evento e cartelas fictícias (75 e 90). README com setup local.
2. **Motor de regras** (`src/lib/engine`): formatos, padrões e instâncias, detecção, ranking, dormido, repetição, empate. **Testes unitários completos** antes de qualquer tela de jogo.
3. **Evento e rodadas:** configuração (seção 5) e trava de formato.
4. **Sorteio + TV:** painel de sorteio com teclado, confirmação, desfazer, histórico; tela de TV em tempo real.
5. **Cadastro de cartelas por foto:** upload, leitura com Claude, validação, grade editável, participantes, série, duplicidade, digitação manual.
6. **Gestão do jogo:** ranking, central de alertas, conferência manual, confirmação de ganhador, prêmios, empate, encerramento automático.
7. **Participante:** QR code, página `/p/[token]`, marcação manual, aviso de esquecido, botão BINGO, reabrir QR.
8. **Relatório + acabamento:** relatório, CSV, impressão, auditoria, estados vazios e mensagens de erro em português, testes E2E dos fluxos principais, deploy na Vercel.

---

## 11. Critérios de aceite (resumo)

- [ ] Gestor cria evento 75 ou 90 e o formato trava após a 1ª cartela
- [ ] Foto de cartela → grade lida → conferência/correção → salva com nome e série opcional, em menos de ~20 s por cartela
- [ ] Duplicidade de série ou grade é bloqueada
- [ ] Número digitado aparece na TV e no celular do participante em < 1 s; desfazer recalcula tudo
- [ ] Ranking correto para cada padrão; "falta 1" destacado
- [ ] Sistema detecta bingo sozinho e alerta o gestor, inclusive bingo dormido
- [ ] Botão BINGO valida corretamente (válido, inválido, dormido, já premiado)
- [ ] Empate: desempate por pedra registrado; regras "volta ao jogo" e "leva o próximo" funcionam
- [ ] Rodada com N prêmios encerra sozinha no N-ésimo ganhador; repetição de ganhador respeita instâncias
- [ ] Participante vê todas as suas cartelas no mesmo link; aviso de esquecido aparece no sorteio seguinte
- [ ] Relatório final com todos os ganhadores e exportação CSV
- [ ] Toda a estrutura de dados tem `organization_id` e RLS (pronta para multi-organização)

---

## 12. Fora do escopo da V1 (não implementar agora)

Cadastro público de novos organizadores, cobrança, venda de cartelas online, geração/impressão de cartelas com QR pelo próprio sistema, sorteio automático (globo virtual) e app nativo.
