"use client";

import { cx } from "@/components/ui";

export function BotaoImprimir() {
  return (
    <button type="button" onClick={() => window.print()} className={cx.botao}>
      Imprimir
    </button>
  );
}
