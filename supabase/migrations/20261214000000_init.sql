-- =====================================================================
-- Bingo Gestor — schema inicial (V1, já multi-organização)
-- =====================================================================

-- ---------- Tipos ----------
create type papel_membro      as enum ('admin', 'auxiliar');
create type formato_bingo     as enum ('75', '90');
create type padrao_jogo       as enum ('linha', 'coluna', 'diagonal', 'cantos', 'duas_linhas', 'cartela_cheia');
create type status_evento     as enum ('preparacao', 'em_andamento', 'encerrado');
create type status_rodada     as enum ('rascunho', 'em_andamento', 'encerrada');
create type modo_dormido      as enum ('ate_proximo_numero', 'qualquer_momento');
create type modo_empate       as enum ('volta_ao_jogo', 'leva_proximo');
create type origem_reclamacao as enum ('botao', 'gestor', 'alerta');
create type status_reclamacao as enum ('pendente', 'confirmada', 'rejeitada');

-- Token longo e aleatório (2 UUIDs v4 = 244 bits) para links de participante e TV.
-- Usa só funções nativas do Postgres (sem depender do schema "extensions").
create or replace function gerar_token() returns text
language sql volatile as $$
  select replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')
$$;

-- ---------- Organizações ----------
create table organizations (
  id          uuid primary key default gen_random_uuid(),
  nome        text not null,
  created_at  timestamptz not null default now()
);

create table organization_members (
  organization_id uuid not null references organizations(id) on delete cascade,
  user_id         uuid not null references auth.users(id) on delete cascade,
  papel           papel_membro not null default 'auxiliar',
  created_at      timestamptz not null default now(),
  primary key (organization_id, user_id)
);

-- ---------- Eventos ----------
create table events (
  id                uuid primary key default gen_random_uuid(),
  organization_id   uuid not null references organizations(id) on delete cascade,
  nome              text not null,
  data              date,
  formato           formato_bingo not null,
  formato_travado   boolean not null default false,
  cartela_digital   boolean not null default true,
  aviso_marcacao    boolean not null default true,
  tv_token          text not null unique default gerar_token(),
  status            status_evento not null default 'preparacao',
  created_at        timestamptz not null default now()
);
create index on events (organization_id);

-- ---------- Participantes ----------
create table participants (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null references organizations(id) on delete cascade,
  event_id         uuid not null references events(id) on delete cascade,
  nome             text not null check (length(trim(nome)) > 0),
  access_token     text not null unique default gerar_token(),
  token_revogado   boolean not null default false,
  created_at       timestamptz not null default now()
);
create index on participants (event_id);

-- ---------- Cartelas ----------
create table cards (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null references organizations(id) on delete cascade,
  event_id         uuid not null references events(id) on delete cascade,
  participant_id   uuid not null references participants(id) on delete cascade,
  codigo_interno   text not null default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  serial           text,
  grade            jsonb not null,
  assinatura       text not null,             -- assinaturaGrade() do motor, p/ duplicidade
  foto_path        text,
  leitura_bruta    jsonb,                      -- resposta original da leitura por IA
  created_by       uuid references auth.users(id),
  created_at       timestamptz not null default now(),
  unique (event_id, codigo_interno),
  unique (event_id, assinatura)
);
create unique index cards_serial_unico on cards (event_id, serial) where serial is not null;
create index on cards (participant_id);

-- ---------- Rodadas e prêmios ----------
create table rounds (
  id                 uuid primary key default gen_random_uuid(),
  organization_id    uuid not null references organizations(id) on delete cascade,
  event_id           uuid not null references events(id) on delete cascade,
  ordem              int not null,
  padrao             padrao_jogo not null,
  qtd_premios        int not null default 1 check (qtd_premios >= 1),
  repetir_ganhador   boolean not null default false,
  modo_dormido       modo_dormido not null default 'ate_proximo_numero',
  modo_empate        modo_empate not null default 'volta_ao_jogo',
  status             status_rodada not null default 'rascunho',
  started_at         timestamptz,
  ended_at           timestamptz,
  created_at         timestamptz not null default now(),
  unique (event_id, ordem)
);

create table prizes (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null references organizations(id) on delete cascade,
  round_id         uuid not null references rounds(id) on delete cascade,
  posicao          int not null check (posicao >= 1),
  descricao        text,
  winner_card_id   uuid references cards(id) on delete set null,
  instancia        text,
  fechado_no_sorteio int,
  awarded_at       timestamptz,
  unique (round_id, posicao)
);

-- ---------- Sorteio ----------
create table draws (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null references organizations(id) on delete cascade,
  round_id         uuid not null references rounds(id) on delete cascade,
  numero           int not null check (numero between 1 and 90),
  ordem            int not null,
  desfeito         boolean not null default false,
  created_by       uuid references auth.users(id),
  created_at       timestamptz not null default now()
);
create unique index draws_numero_unico on draws (round_id, numero) where not desfeito;
create unique index draws_ordem_unica  on draws (round_id, ordem)  where not desfeito;

-- ---------- Reclamações, instâncias consumidas, desempates ----------
create table claims (
  id                 uuid primary key default gen_random_uuid(),
  organization_id    uuid not null references organizations(id) on delete cascade,
  round_id           uuid not null references rounds(id) on delete cascade,
  card_id            uuid not null references cards(id) on delete cascade,
  instancia          text,
  fechado_no_sorteio int,
  origem             origem_reclamacao not null,
  status             status_reclamacao not null default 'pendente',
  validado_excecao   boolean not null default false,   -- "validar mesmo assim" (dormido)
  created_at         timestamptz not null default now()
);
create index on claims (round_id, status);

create table consumed_instances (
  organization_id  uuid not null references organizations(id) on delete cascade,
  round_id         uuid not null references rounds(id) on delete cascade,
  card_id          uuid not null references cards(id) on delete cascade,
  instancia        text not null,
  created_at       timestamptz not null default now(),
  primary key (round_id, card_id, instancia)
);

create table tiebreaks (
  id                uuid primary key default gen_random_uuid(),
  organization_id   uuid not null references organizations(id) on delete cascade,
  round_id          uuid not null references rounds(id) on delete cascade,
  posicao_premio    int not null,
  card_ids          uuid[] not null,
  pedras            jsonb,                 -- { card_id: pedra }
  ordem_final       uuid[],
  resolvido_por     uuid references auth.users(id),
  created_at        timestamptz not null default now()
);

-- ---------- Auditoria ----------
create table audit_log (
  id               bigint generated always as identity primary key,
  organization_id  uuid not null references organizations(id) on delete cascade,
  actor            uuid references auth.users(id),
  acao             text not null,
  payload          jsonb,
  created_at       timestamptz not null default now()
);
create index on audit_log (organization_id, created_at desc);

-- =====================================================================
-- Regras no banco
-- =====================================================================

-- Formato trava na primeira cartela cadastrada.
create or replace function travar_formato_evento() returns trigger
language plpgsql as $$
begin
  update events set formato_travado = true where id = new.event_id and not formato_travado;
  return new;
end $$;

create trigger cards_trava_formato after insert on cards
for each row execute function travar_formato_evento();

create or replace function impedir_troca_formato() returns trigger
language plpgsql as $$
begin
  if old.formato_travado and new.formato <> old.formato then
    raise exception 'O formato do evento não pode mudar depois que cartelas foram cadastradas.';
  end if;
  return new;
end $$;

create trigger events_formato_travado before update on events
for each row execute function impedir_troca_formato();

-- Faixa do número conforme o formato do evento.
create or replace function validar_numero_sorteio() returns trigger
language plpgsql as $$
declare
  f formato_bingo;
begin
  select e.formato into f from rounds r join events e on e.id = r.event_id where r.id = new.round_id;
  if (f = '75' and new.numero > 75) then
    raise exception 'Número % fora da faixa do bingo de 75.', new.numero;
  end if;
  return new;
end $$;

create trigger draws_valida_numero before insert on draws
for each row execute function validar_numero_sorteio();

-- =====================================================================
-- Segurança (RLS)
-- =====================================================================

create or replace function eh_membro(org uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from organization_members m where m.organization_id = org and m.user_id = auth.uid()
  )
$$;

create or replace function eh_admin(org uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from organization_members m
    where m.organization_id = org and m.user_id = auth.uid() and m.papel = 'admin'
  )
$$;

alter table organizations        enable row level security;
alter table organization_members enable row level security;
alter table events               enable row level security;
alter table participants         enable row level security;
alter table cards                enable row level security;
alter table rounds               enable row level security;
alter table prizes               enable row level security;
alter table draws                enable row level security;
alter table claims               enable row level security;
alter table consumed_instances   enable row level security;
alter table tiebreaks            enable row level security;
alter table audit_log            enable row level security;

-- Organizações e membros: leitura para membros; escrita só admin.
create policy org_select on organizations for select using (eh_membro(id));
create policy org_update on organizations for update using (eh_admin(id));
create policy membros_select on organization_members for select using (eh_membro(organization_id));
create policy membros_admin on organization_members for all
  using (eh_admin(organization_id)) with check (eh_admin(organization_id));

-- Leitura para membros em todas as tabelas de domínio.
do $$
declare t text;
begin
  foreach t in array array['events','participants','cards','rounds','prizes','draws',
                           'claims','consumed_instances','tiebreaks','audit_log'] loop
    execute format('create policy %1$s_select on %1$s for select using (eh_membro(organization_id))', t);
  end loop;
end $$;

-- Auxiliares (e admins) cadastram participantes e cartelas.
create policy participants_insert on participants for insert with check (eh_membro(organization_id));
create policy participants_update on participants for update using (eh_membro(organization_id));
create policy cards_insert on cards for insert with check (eh_membro(organization_id));
create policy cards_update on cards for update using (eh_membro(organization_id));
create policy cards_delete on cards for delete using (eh_admin(organization_id));
create policy participants_delete on participants for delete using (eh_admin(organization_id));

-- Somente admin conduz o jogo.
do $$
declare t text;
begin
  foreach t in array array['events','rounds','prizes','draws','claims','consumed_instances','tiebreaks'] loop
    execute format('create policy %1$s_admin_insert on %1$s for insert with check (eh_admin(organization_id))', t);
    execute format('create policy %1$s_admin_update on %1$s for update using (eh_admin(organization_id))', t);
    execute format('create policy %1$s_admin_delete on %1$s for delete using (eh_admin(organization_id))', t);
  end loop;
end $$;

create policy audit_insert on audit_log for insert with check (eh_membro(organization_id));

-- Participante e TV NÃO acessam tabelas diretamente: rotas de servidor validam
-- o token e respondem com service role. O tempo real para eles é via Broadcast.

-- =====================================================================
-- Primeiro acesso: cria a organização do usuário logado (V1)
-- =====================================================================
create or replace function criar_minha_organizacao(p_nome text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  org uuid;
begin
  if auth.uid() is null then
    raise exception 'É preciso estar logado.';
  end if;
  select organization_id into org from organization_members where user_id = auth.uid() limit 1;
  if org is not null then
    return org;
  end if;
  insert into organizations (nome) values (p_nome) returning id into org;
  insert into organization_members (organization_id, user_id, papel) values (org, auth.uid(), 'admin');
  return org;
end $$;

-- =====================================================================
-- Tempo real (gestor logado)
-- =====================================================================
alter publication supabase_realtime add table draws, rounds, prizes, claims, tiebreaks, cards;

-- =====================================================================
-- Storage: fotos das cartelas (bucket privado)
-- =====================================================================
insert into storage.buckets (id, name, public) values ('cartelas', 'cartelas', false)
on conflict (id) do nothing;

-- Caminho esperado: <organization_id>/<event_id>/<arquivo>.jpg
create policy cartelas_foto_select on storage.objects for select
  using (bucket_id = 'cartelas' and eh_membro(((storage.foldername(name))[1])::uuid));
create policy cartelas_foto_insert on storage.objects for insert
  with check (bucket_id = 'cartelas' and eh_membro(((storage.foldername(name))[1])::uuid));
