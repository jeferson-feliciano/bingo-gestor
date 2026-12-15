"use client";

import QRCode from "qrcode";
import { useEffect, useState } from "react";

/** QR code com o link da cartela do participante. */
export function QrParticipante({ token, tamanho = 280 }: { token: string; tamanho?: number }) {
  const [src, setSrc] = useState<string | null>(null);
  const [link, setLink] = useState("");

  useEffect(() => {
    const url = `${window.location.origin}/p/${token}`;
    QRCode.toDataURL(url, { margin: 1, width: tamanho * 2, color: { dark: "#1a1d3a", light: "#ffffff" } })
      .then((dataUrl) => {
        setLink(url);
        setSrc(dataUrl);
      })
      .catch(() => setSrc(null));
  }, [token, tamanho]);

  return (
    <div className="flex w-full min-w-0 flex-col items-center gap-3">
      <div
        className="flex items-center justify-center rounded-painel bg-papel p-3 ring-1 ring-traco"
        style={{ width: tamanho + 24, height: tamanho + 24 }}
      >
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="QR code da cartela do participante" width={tamanho} height={tamanho} />
        ) : (
          <span className="text-sm text-apagado">Gerando QR code…</span>
        )}
      </div>
      {link && <p className="w-full truncate text-center text-xs text-apagado">{link}</p>}
    </div>
  );
}
