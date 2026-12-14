import "server-only";

import { criarClienteAdmin } from "@/lib/supabase/admin";
import { canalDoEvento, EVENTO_MUDOU } from "@/lib/realtime/canais";

/**
 * Avisa TVs e celulares conectados que o estado do evento mudou.
 * As telas respondem buscando o estado completo (nunca confiam só no aviso).
 * Falha no aviso não pode derrubar a operação: as telas também consultam periodicamente.
 */
export async function avisarMudanca(tvToken: string) {
  try {
    const canal = criarClienteAdmin().channel(canalDoEvento(tvToken));
    await canal.httpSend(EVENTO_MUDOU, { em: Date.now() });
  } catch (e) {
    console.error("Falha ao enviar aviso em tempo real", e);
  }
}
