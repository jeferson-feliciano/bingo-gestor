# Design: telas do gestor

Direção: **moderno e limpo**. Quem usa é o gestor, no celular, com uma fila de gente na frente e o
globo girando. A tela tem que ser rápida de ler e difícil de errar.

## A ideia central

**Cada letra tem sua cor**, e o número carrega a cor da letra em todo lugar: na bola do último número,
no botão de lançar enquanto você digita, no painel e no histórico. Digitou 42, o botão fica da cor do N.
Esse é o único elemento ousado. Todo o resto é quieto.

## Cores

| Nome | Hex | Uso |
|---|---|---|
| Tinta | `#1A1D3A` | Texto principal, botões primários |
| Névoa | `#F3F4F9` | Fundo da página (cinza-azulado frio, nada de creme) |
| Papel | `#FFFFFF` | Superfícies |
| Traço | `#E2E4EE` | Bordas e divisórias |
| Apagado | `#676B8A` | Texto secundário |
| B | `#2F6BFF` | Azul |
| I | `#E6366F` | Framboesa |
| N | `#11A683` | Verde-água |
| G | `#F59E0B` | Tangerina |
| O | `#7A4BEB` | Violeta |

No bingo 90, as colunas de dezenas usam as cinco cores em ciclo.

## Tipografia

**Rubik** (variável, hospedada no próprio app). Os cantos arredondados combinam com as bolas, e o
desenho dos números é bem largo e legível. É uma família só: peso 800 para números e títulos, 400–500
para o texto. Os números usam algarismos tabulares.

## Forma

- **Bolas** são círculos perfeitos e aparecem só onde há um número sorteado.
- **Painéis** usam raio de 20 px, com borda de 1,5 px no lugar de sombra.
- **Campos e botões** usam raio de 14 px e altura mínima de 48 px, bom para o toque.
- Sem gradientes decorativos, sem rótulos em caixa alta, sem setas em botões.

## Layout

```
Celular (sorteio)             Notebook (sorteio)
┌───────────────────┐         ┌─────────────────────────────────────┐
│ ● Rodada 2  Linha │         │ ● Rodada 2  Linha     valendo 2º    │
│ ( N 42 )  15 saí- │         │ ┌─────────┐  ┌───────────────────┐  │
│           ram     │         │ │ (N 42)  │  │ B ○○●○○○●○○…      │  │
│ ┌───────────────┐ │         │ │ teclado │  │ I ○○○●○○○…        │  │
│ │      27       │ │         │ │ 1 2 3   │  │ N …               │  │
│ │ 1  2  3       │ │         │ │ …       │  │ G …               │  │
│ │ …     [Lançar]│ │         │ └─────────┘  │ O …               │  │
│ └───────────────┘ │         │              │ histórico ●●●●    │  │
│ painel B I N G O  │         │              └───────────────────┘  │
└───────────────────┘         └─────────────────────────────────────┘
```

As rodadas do evento são uma **sequência**. Por isso aparecem como linha do tempo numerada, com o
círculo do número indicando o estado: contorno para não iniciada, cor para em andamento, cinza para
encerrada.

Texto alinhado à esquerda. Números grandes centralizados dentro das bolas.
