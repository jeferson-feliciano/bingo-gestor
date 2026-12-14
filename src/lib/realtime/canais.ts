/** Nome do canal de Broadcast de um evento. O token (256 bits) impede adivinhar o canal. */
export function canalDoEvento(tvToken: string) {
  return `evento:${tvToken}`;
}

export const EVENTO_MUDOU = "mudou";
