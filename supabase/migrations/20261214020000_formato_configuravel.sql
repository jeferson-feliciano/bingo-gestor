-- Formato configurável: último número (ex.: 60, 75) e centro livre opcional na cartela de 5 colunas.
alter table events add column numero_maximo int not null default 75;
alter table events add column centro_livre boolean not null default true;
update events set numero_maximo = 90, centro_livre = false where formato = '90';

alter table events add constraint events_numero_maximo_ok check (
  (formato = '90' and numero_maximo = 90)
  or (formato = '75' and numero_maximo between 25 and 99 and numero_maximo % 5 = 0)
);

alter table draws drop constraint if exists draws_numero_check;
alter table draws add constraint draws_numero_check check (numero between 1 and 99);

-- O formato inteiro (layout, último número e centro) trava na primeira cartela.
create or replace function impedir_troca_formato() returns trigger
language plpgsql as $$
begin
  if old.formato_travado and (
    new.formato <> old.formato
    or new.numero_maximo <> old.numero_maximo
    or new.centro_livre <> old.centro_livre
  ) then
    raise exception 'O formato do evento não pode mudar depois que cartelas foram cadastradas.';
  end if;
  return new;
end $$;

-- Número sorteado precisa estar entre 1 e o último número do evento.
create or replace function validar_numero_sorteio() returns trigger
language plpgsql as $$
declare
  maximo int;
begin
  select e.numero_maximo into maximo from rounds r join events e on e.id = r.event_id where r.id = new.round_id;
  if new.numero > maximo then
    raise exception 'Número % fora da faixa deste bingo (1 a %).', new.numero, maximo;
  end if;
  return new;
end $$;
