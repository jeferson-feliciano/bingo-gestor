/**
 * Tipos do motor de regras do Bingo Gestor.
 * O motor é puro: não acessa banco, rede nem relógio.
 */

/** Disposição da cartela: "75" = 5 colunas B-I-N-G-O; "90" = 3 linhas × 9 colunas. */
export type Layout = "75" | "90";

/** Formato completo da cartela usada no evento. */
export interface Formato {
  layout: Layout;
  /** Último número do bingo (ex.: 60, 75). No layout 90 é sempre 90. */
  maximo: number;
  /** Centro da cartela livre (só no layout de 5 colunas). */
  centroLivre: boolean;
}

/** Aceita o formato completo ou só o layout (usa os padrões: 1–75 com centro livre, ou 1–90). */
export type FormatoEntrada = Formato | Layout;

/** null = célula livre (centro do 75) ou vazia (cartela 90). */
export type Celula = number | null;

/** Grade em linhas: grade[linha][coluna]. 75 → 5×5, 90 → 3×9. */
export type Grade = Celula[][];

export type Padrao75 = "linha" | "coluna" | "diagonal" | "cantos" | "cartela_cheia";
export type Padrao90 = "linha" | "duas_linhas" | "cartela_cheia";
export type Padrao = Padrao75 | Padrao90;

export type Posicao = readonly [linha: number, coluna: number];

/** Uma forma concreta de completar o padrão (ex.: "linha-2", "diagonal-principal"). */
export interface Instancia {
  id: string;
  rotulo: string;
  posicoes: readonly Posicao[];
}

export interface Cartela {
  id: string;
  grade: Grade;
}

export type ModoDormido = "ate_proximo_numero" | "qualquer_momento";
export type ModoEmpate = "volta_ao_jogo" | "leva_proximo";

export interface ConfigRodada {
  formato: FormatoEntrada;
  /** Um ou mais tipos de jogo; vale o que fechar primeiro. */
  padroes: Padrao[];
  qtdPremios: number;
  repetirGanhador: boolean;
  modoDormido: ModoDormido;
  modoEmpate: ModoEmpate;
}

/** Referência a uma instância de padrão de uma cartela. */
export interface RefInstancia {
  cartelaId: string;
  instanciaId: string;
}

export interface EstadoRodada {
  config: ConfigRodada;
  /** Números sorteados, na ordem (desfeitos já removidos). */
  sorteios: number[];
  /** Instâncias que já ganharam prêmio, na ordem dos prêmios. */
  premiacoes: RefInstancia[];
  /** Instâncias que perderam desempate no modo "volta ao jogo" e não valem mais. */
  consumidas: RefInstancia[];
}

export interface Fechamento extends RefInstancia {
  /** Índice (0-based) em `sorteios` do número que completou a instância. */
  fechadoNoSorteio: number;
}
