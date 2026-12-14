-- Equipe: guarda o e-mail do membro para exibir na tela de equipe.
alter table organization_members add column email text;
update organization_members m set email = u.email from auth.users u where u.id = m.user_id;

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
  insert into organization_members (organization_id, user_id, papel, email)
  values (org, auth.uid(), 'admin', (select email from auth.users where id = auth.uid()));
  return org;
end $$;

-- Apagar fotos das cartelas do evento (gestor).
create policy cartelas_foto_delete on storage.objects for delete
  using (bucket_id = 'cartelas' and eh_admin(((storage.foldername(name))[1])::uuid));
