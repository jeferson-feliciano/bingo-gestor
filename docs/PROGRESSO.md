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
  - tokens de participante/TV com 244 bits aleatórios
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

## ✅ Etapa 3: Evento e rodadas
- Lista de eventos (`/gestor`), criação (`/gestor/evento/novo`) e página do evento (`/gestor/evento/[id]`)
- Evento: nome, data, formato 75/90 (bloqueado após a 1ª cartela), cartela no celular, aviso de marcação esquecida
- Rodadas: tipo de jogo (conforme o formato), quantidade e descrição dos prêmios, repetir ganhador,
  modo dormido, modo de empate (só aparece com mais de 1 prêmio)
- Iniciar (só uma rodada em andamento por vez), encerrar manualmente (com auditoria) e excluir rodada não iniciada
- Links da TV: abrir e copiar

## ✅ Etapa 4: Sorteio + TV em tempo real
- Painel de sorteio (`/gestor/evento/[id]/rodada/[rid]`): teclado numérico grande, confirmação em tela cheia,
  teclado físico (números, Enter, Esc, Backspace), desfazer último (com confirmação e auditoria),
  ordem do sorteio e painel com todos os números
- Validações no servidor: rodada em andamento, faixa do formato, número repetido, conflito entre dois aparelhos
- TV (`/tv/[token]`): último número gigante com letra e animação, 5 anteriores, painel completo,
  rodada, tipo de jogo, prêmio da vez, aviso da regra de dormido, botão de tela cheia
- Tempo real: o servidor envia um aviso pelo Supabase Realtime (Broadcast) e cada tela busca o estado completo
  (`/api/tv/[token]`). Também atualiza ao reconectar, ao voltar para a aba e a cada 10–15 s, por segurança.
- Indicador "Ao vivo / Reconectando" no gestor e na TV
- 47 testes passando

## ✅ Novo visual do gestor
- Direção "moderno e limpo" ([`DESIGN.md`](DESIGN.md)): cada letra B-I-N-G-O tem sua cor, e o número leva a cor
  da letra em toda parte (bola, botão Lançar enquanto digita, painel, histórico, TV)
- Fonte Rubik hospedada no próprio app, painéis com borda em vez de sombra, botões de 48 px para o toque
- Rodadas em linha do tempo numerada; tipo de jogo escolhido por miniatura da cartela com o padrão destacado
- Formato do evento com miniatura da cartela (5×5 ou 3×9)

## ✅ Vários tipos de jogo na mesma rodada
- A rodada aceita mais de um tipo (ex.: linha, coluna ou diagonal), e ganha quem fechar primeiro
- "Cartela cheia" não combina com outros tipos, porque eles sempre fechariam antes
- Banco: `rounds.padroes` (lista) no lugar de `rounds.padrao` (migration `20261214010000_varios_padroes.sql`)
- 55 testes

## ✅ Formato da cartela configurável
- Cartela de 5 colunas B-I-N-G-O com **último número livre** (25 a 99, múltiplo de 5; atalhos 1 a 60 e 1 a 75)
- Faixas divididas igualmente por coluna (1 a 60: B 1–12, I 13–24, N 25–36, G 37–48, O 49–60)
- **Centro livre opcional**
- Layout, último número e centro travam juntos na 1ª cartela; o banco recusa número acima do último
- Painel, cores, teclado e TV se ajustam ao formato (ex.: 12 números por letra no 1 a 60)
- Migration `20261214020000_formato_configuravel.sql`; 62 testes

## ✅ Etapa 5: Cadastro de cartelas por foto
- `/gestor/evento/[id]/cartelas/nova`: tirar foto, reduzida no celular para no máximo 1600 px
- A foto fica guardada no Storage, e o Claude (visão, saída estruturada) lê os números e a série
- O gestor confere numa grade editável, com as células suspeitas em vermelho (validarGrade em tempo real)
- Nome com sugestão de quem já está cadastrado (uma pessoa pode ter várias cartelas) e série opcional
- Série e grade duplicadas são bloqueadas, com mensagem dizendo de quem é a cartela
- QR code ao salvar (se "cartela no celular" estiver ligado). Também dá para digitar os números sem foto
- `/gestor/evento/[id]/cartelas`: lista com busca, QR code de novo e exclusão de cartela (gestor)
- Sem `ANTHROPIC_API_KEY`, o cadastro cai para digitação manual com a foto ao lado

## ✅ Página do participante (parte da etapa 7)
- `/p/[token]`: todas as cartelas da pessoa, último número, rodada e prêmio da vez, em tempo real
- Marcação manual guardada no celular, com aviso de número esquecido no sorteio seguinte
- Ainda falta: botão BINGO! (depende da etapa 6)

## ✅ Equipe e exclusão de eventos
- `/gestor/equipe`: adicionar pessoa (e-mail + senha inicial + papel Gestor/Ajudante), trocar papel, remover
- Proteções: não remove a si mesmo e não deixa a equipe sem gestor
- Excluir evento (lista e configurações), com confirmação digitando o nome. Apaga também as fotos
- Migration `20261214030000_equipe.sql`

## ✅ Etapa 6: Gestão do jogo
- O painel de sorteio ganhou a **central do jogo**, que é recalculada a cada número sorteado:
  - **Bingo detectado** automaticamente, inclusive para quem marca no papel. Abre "Conferir e confirmar",
    que mostra a cartela com os números sorteados e o padrão vencedor contornado
  - **Empate**: cartelas que fecharam com o mesmo número são agrupadas, com desempate pela pedra digitada.
    Pedra igual pede nova tirada. Respeita "volta ao jogo" e "leva o próximo"
  - **Bingo não pedido (dormido)**: aviso por alguns números, com "Validar mesmo assim" registrado como exceção
  - No modo "qualquer momento", quem fechou antes tem prioridade
- **Prêmios**: lista com ganhador, padrão e número que fechou. A rodada encerra sozinha no último prêmio
- **Perto de ganhar**: ranking com quanto falta e quais números
- **Conferir cartela**: busca por nome, código ou série e resposta na hora (válido, dormido ou quanto falta)
- Não deixa desfazer um número que fechou prêmio já entregue
- **TV**: anúncio "BINGO! Nome" por 25 s e lista de ganhadores; o celular do participante também mostra a lista
- Motor: `avaliarConfirmacao` + testes (70 no total)

## ✅ Etapa 7: Botão BINGO! no celular
- Botão fixo na tela do participante durante a rodada. O servidor confere **todas** as cartelas da pessoa
  com os números sorteados (nunca com as marcações) e responde: bingo enviado, dormido ou quanto falta
- Pedido válido fica registrado (`claims`, origem "botao") e aparece no painel do gestor como
  "pediu pelo celular". Ao confirmar o ganhador, o pedido é marcado como confirmado

## ✅ Etapa 8: Relatório do evento
- `/gestor/evento/[id]/relatorio`: resumo (rodadas, prêmios entregues, cartelas, participantes) e, por rodada,
  ganhadores com cartela, série, padrão, número que fechou e horário, além de desempates, exceções e a ordem dos números
- **Imprimir** (layout próprio para papel) e **Baixar planilha** (CSV com `;`, abre direto no Excel)

## ✅ Desfazer premiação
- Botão "Desfazer" na última premiação da lista de prêmios, com confirmação
- Desfaz o lote inteiro: um ganhador sozinho, ou todos os prêmios de um mesmo desempate. Os perdedores do
  desempate voltam ao jogo
- Reabre a rodada se ela tinha encerrado com esse prêmio. Recusa se outra rodada já estiver em andamento
- Pedido feito pelo celular volta a "pendente"; registro `desfazer_premiacao` no histórico
- Tudo o que uma confirmação grava usa o mesmo horário, e é por ele que o "desfazer" encontra o lote

## ✅ Equipe: usuário, troca de senha e administrador principal
- Migration `20261215000000_usuario_e_dono.sql` (aplicada no Supabase em 15/12)
- Pessoa pode entrar com nome de usuário (sem e-mail): o login usa o e-mail interno
  `usuario@usuarios.bingo-gestor.invalid` (domínio reservado, nunca recebe mensagens). `src/lib/usuario.ts`
- Login aceita "Usuário ou e-mail"
- Minha conta (`/gestor/conta`): troca de senha, conferindo a senha atual
- `organizations.dono`: administrador principal. Só ele exclui pessoas (RLS + action); não pode ser
  rebaixado nem trocado (triggers). Excluir apaga também a conta de acesso, se a pessoa não estiver em outra
  equipe; os registros dela ficam sem autor (FKs `on delete set null`)

## ✅ Tela inicial animada
- `src/app/_inicio/`: bolinhas com física em canvas (gravidade, quique, colisão; arrastar e arremessar,
  tocar no vazio faz pular, saltos sozinhas de tempos em tempos; param com o número de pé)
- Demonstração de sorteio: a bola sorteada cai no meio das outras
- Tema claro/escuro (botão no topo; salvo no aparelho; na 1ª visita segue o sistema). Classe `.tema-escuro`
  troca as variáveis de cor; por enquanto só na tela inicial
- Respeita "reduzir movimento"; pausa quando a tela não está visível

## ✅ Links novos e recuperação de senha
- "Cancelar este link e gerar outro" no QR do participante e "Trocar link da TV" na página do evento
  (`links-actions.ts`, só gestor, com auditoria). Tela aberta com link antigo mostra "Este link não vale mais"
- Página 404 em português (`app/not-found.tsx`)
- Administrador principal define senha nova para alguém da equipe (botão "Nova senha"; service role)
- "Esqueci minha senha" no login (só para quem entra com e-mail): `resetPasswordForEmail` →
  `/auth/confirmar` (troca o código PKCE por sessão) → `/gestor/conta/nova-senha`. O link precisa ser aberto
  no mesmo navegador. Supabase: Redirect URLs precisa aceitar `https://bingo-gestor.vercel.app/**`
- Login: `voltar` só aceita caminhos do próprio sistema

## 🐞 Correções
- Cadastro por foto: a foto ia como texto base64 e passava do limite das Server Actions (1 milhão de
  caracteres) — "Maximum array nesting exceeded". Agora vai como arquivo, dentro de um FormData
- Leitura pela IA: o modelo recusou `tool_choice` forçado ("tool"/"any"). Agora usa "auto", pede a
  ferramenta no texto e, se vier texto, lê o JSON dele

- Celular: a grade da tela de sorteio (e de outros formulários) não tinha coluna definida no celular e
  se alargava para caber textos longos, cortando a tela. Agora usa `grid-cols-1` (minmax(0,1fr)).
  E-mail longo quebra linha; textos do jogo quebram linha em vez de "…"; prêmio entregue leva bola e
  "Desfazer" para baixo; relatório mostra os prêmios em lista no celular. Conferido em 360 e 390 px
  em todas as telas (exceto a TV)

- Aviso "Date.now() while prerendering" em toda página do gestor: o cliente Supabase lia o relógio ao
  carregar a sessão. `criarClienteServidor` agora chama `await io()` antes

## ⏭️ Ideias para depois
- Testes de ponta a ponta (Playwright) contra um Supabase de teste
- Mostrar o empate também na TV
- Plataforma para vários organizadores (a estrutura já está pronta)
