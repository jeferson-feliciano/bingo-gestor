"use client";

import { useEffect, useRef, useState } from "react";
import { criarClienteNavegador } from "@/lib/supabase/client";
import { canalDoEvento, EVENTO_MUDOU } from "./canais";

export type StatusConexao = "conectando" | "online" | "reconectando";

/**
 * Escuta o canal do evento e chama `aoMudar` a cada aviso, ao (re)conectar
 * e periodicamente (rede de segurança). `aoMudar` deve buscar o estado completo.
 */
export function useCanalEvento(tvToken: string | null, aoMudar: () => void, intervaloSegurancaMs = 15000) {
  const [status, setStatus] = useState<StatusConexao>("conectando");
  const callback = useRef(aoMudar);
  useEffect(() => {
    callback.current = aoMudar;
  }, [aoMudar]);

  useEffect(() => {
    if (!tvToken) return;
    const supabase = criarClienteNavegador();
    const canal = supabase
      .channel(canalDoEvento(tvToken))
      .on("broadcast", { event: EVENTO_MUDOU }, () => callback.current())
      .subscribe((s) => {
        if (s === "SUBSCRIBED") {
          setStatus("online");
          callback.current();
        } else if (s === "CHANNEL_ERROR" || s === "TIMED_OUT" || s === "CLOSED") {
          setStatus("reconectando");
        }
      });

    const timer = setInterval(() => callback.current(), intervaloSegurancaMs);
    const aoVoltar = () => {
      if (document.visibilityState === "visible") callback.current();
    };
    document.addEventListener("visibilitychange", aoVoltar);
    window.addEventListener("online", aoVoltar);

    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", aoVoltar);
      window.removeEventListener("online", aoVoltar);
      supabase.removeChannel(canal);
    };
  }, [tvToken, intervaloSegurancaMs]);

  return status;
}
