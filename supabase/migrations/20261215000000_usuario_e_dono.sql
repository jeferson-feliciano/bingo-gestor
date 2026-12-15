-- Equipe: login por nome de usuário, administrador principal (dono) e exclusão de contas.

-- ---------- Administrador principal ----------
alter table organizations add column dono uuid references auth.users(id) on delete set null;

-- Quem criou a organização é o primeiro gestor dela.
update organizations o set dono = (
  select m.user_id from organization_members m
  where m.organization_id = o.id and m.papel = 'admin'
  order by m.created_at
  limit 1
);

-- O dono não muda por engano (nem por outro gestor).
create or replace function trava_dono() returns trigger
language plpgsql set search_path = public as $$
begin
  if old.dono is not null and new.dono is distinct from old.dono then
    raise exception 'O administrador principal não pode ser trocado por aqui.';
  end if;
  return new;
end $$;

create trigger organizations_trava_dono before update on organizations
  for each row execute function trava_dono();

create or replace function eh_dono(org uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from organizations o where o.id = org and o.dono = auth.uid())
$$;

-- ---------- Nome de usuário ----------
-- Quem entra sem e-mail tem um nome de usuário; o login usa um e-mail interno derivado dele.
alter table organization_members add column usuario text
  check (usuario ~ '^[a-z0-9][a-z0-9._-]{2,29}$');

-- ---------- Membros: quem pode o quê ----------
drop policy membros_admin on organization_members;

create policy membros_insert on organization_members for insert
  with check (eh_admin(organization_id));

create policy membros_update on organization_members for update
  using (eh_admin(organization_id)) with check (eh_admin(organization_id));

-- Só o administrador principal exclui pessoas, e nunca a si mesmo.
create policy membros_delete on organization_members for delete
  using (eh_dono(organization_id) and user_id <> auth.uid());

-- O administrador principal continua gestor.
create or replace function trava_papel_do_dono() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.papel <> 'admin'
     and exists (select 1 from organizations o where o.id = new.organization_id and o.dono = new.user_id) then
    raise exception 'O administrador principal precisa continuar como gestor.';
  end if;
  return new;
end $$;

create trigger organization_members_trava_papel before update of papel on organization_members
  for each row execute function trava_papel_do_dono();

-- ---------- Excluir a conta de quem saiu da equipe ----------
-- Registros feitos pela pessoa ficam, sem o autor.
alter table cards drop constraint cards_created_by_fkey,
  add constraint cards_created_by_fkey foreign key (created_by) references auth.users(id) on delete set null;
alter table draws drop constraint draws_created_by_fkey,
  add constraint draws_created_by_fkey foreign key (created_by) references auth.users(id) on delete set null;
alter table tiebreaks drop constraint tiebreaks_resolvido_por_fkey,
  add constraint tiebreaks_resolvido_por_fkey foreign key (resolvido_por) references auth.users(id) on delete set null;
alter table audit_log drop constraint audit_log_actor_fkey,
  add constraint audit_log_actor_fkey foreign key (actor) references auth.users(id) on delete set null;

-- ---------- Nova organização: quem cria é o dono ----------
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
  insert into organizations (nome, dono) values (p_nome, auth.uid()) returning id into org;
  insert into organization_members (organization_id, user_id, papel, email)
  values (org, auth.uid(), 'admin', (select email from auth.users where id = auth.uid()));
  return org;
end $$;
