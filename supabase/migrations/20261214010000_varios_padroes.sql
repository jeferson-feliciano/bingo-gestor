-- Uma rodada pode ter vários tipos de jogo (ex.: linha OU coluna OU diagonal; vale o que fechar primeiro).
alter table rounds add column padroes padrao_jogo[];
update rounds set padroes = array[padrao];
alter table rounds alter column padroes set not null;
alter table rounds add constraint rounds_padroes_nao_vazio check (cardinality(padroes) >= 1);
alter table rounds drop column padrao;
