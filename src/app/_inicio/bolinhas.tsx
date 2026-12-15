"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { FORMATO_PADRAO, letraDoNumero } from "@/lib/engine";
import { corDoNumero } from "@/lib/cores";

interface Bola {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  n: number;
  cor: string;
  letra: string;
  /** Rotação do rótulo, para parecer que a bola gira ao rolar. */
  giro: number;
}

export interface BolinhasApi {
  /** Joga uma bola nova de cima (a sorteada na demonstração). */
  soltar: (n: number) => void;
}

const GRAVIDADE = 1900;
const QUIQUE = 0.74;
const MAX_BOLAS = 22;

function novaBola(n: number, x: number, y: number, r: number): Bola {
  return {
    x,
    y,
    vx: (Math.random() - 0.5) * 500,
    vy: (Math.random() - 0.5) * 200,
    r,
    n,
    cor: corDoNumero(FORMATO_PADRAO["75"], n),
    letra: letraDoNumero(FORMATO_PADRAO["75"], n),
    giro: 0,
  };
}

/**
 * Bolinhas de bingo que caem, quicam e batem umas nas outras.
 * Arraste para jogar uma bola; toque no vazio para fazer todas pularem.
 */
export const Bolinhas = forwardRef<BolinhasApi, { escuro: boolean; className?: string }>(function Bolinhas(
  { escuro, className = "" },
  ref,
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bolas = useRef<Bola[]>([]);
  const tamanho = useRef({ w: 0, h: 0, r: 30 });
  const escuroRef = useRef(escuro);
  const parado = useRef(false);

  useEffect(() => {
    escuroRef.current = escuro;
  }, [escuro]);

  useImperativeHandle(ref, () => ({
    soltar(n: number) {
      const { w, r } = tamanho.current;
      if (!w) return;
      const b = novaBola(n, w / 2 + (Math.random() - 0.5) * w * 0.3, -r * 1.5, r * 1.15);
      b.vy = 300;
      bolas.current.push(b);
      if (bolas.current.length > MAX_BOLAS) bolas.current.shift();
    },
  }));

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const reduzir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let largura = 0;

    function medir() {
      const caixa = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(caixa.width * dpr);
      canvas.height = Math.round(caixa.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const r = Math.max(20, Math.min(38, caixa.width / 11));
      tamanho.current = { w: caixa.width, h: caixa.height, r };
      if (!bolas.current.length || Math.abs(caixa.width - largura) > 80) {
        // Uma de cada letra primeiro, depois números variados.
        const nums = [7, 21, 33, 52, 68, 3, 18, 41, 59, 74, 12, 27, 45, 49, 63, 1];
        const qtd = caixa.width < 500 ? 11 : 16;
        bolas.current = nums.slice(0, qtd).map((n, i) =>
          novaBola(
            n,
            r + ((i * 0.618 * caixa.width) % (caixa.width - 2 * r)),
            reduzir ? caixa.height - r - (i % 3) * r * 1.9 : -r * (1 + i * 1.6),
            r,
          ),
        );
      }
      largura = caixa.width;
    }

    // ---------- Física ----------
    function passo(dt: number) {
      const { w, h } = tamanho.current;
      const lista = bolas.current;
      for (const b of lista) {
        if (b === arrastando?.bola) continue;
        b.vy += GRAVIDADE * dt;
        b.vx *= 1 - 0.25 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.y + b.r > h) {
          b.y = h - b.r;
          b.vy = -Math.abs(b.vy) * QUIQUE;
          if (Math.abs(b.vy) < 40) b.vy = 0;
          b.vx *= 0.985; // atrito no chão
        }
        if (b.x - b.r < 0) {
          b.x = b.r;
          b.vx = Math.abs(b.vx) * QUIQUE;
        } else if (b.x + b.r > w) {
          b.x = w - b.r;
          b.vx = -Math.abs(b.vx) * QUIQUE;
        }
        if (b.y - b.r < -h) b.vy = Math.max(b.vy, 0); // não some para cima
        b.giro += (b.vx * dt) / b.r;
        // Parada, a bola "assenta" com o número de pé, para dar para ler.
        if (Math.abs(b.vx) < 60 && Math.abs(b.vy) < 120) {
          const volta = Math.PI * 2;
          const desvio = ((((b.giro + Math.PI) % volta) + volta) % volta) - Math.PI;
          b.giro -= desvio * Math.min(1, dt * 5);
        }
      }
      // Colisões entre bolas (impulso elástico com perda).
      for (let i = 0; i < lista.length; i++) {
        for (let j = i + 1; j < lista.length; j++) {
          const a = lista[i];
          const b = lista[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const min = a.r + b.r;
          const d2 = dx * dx + dy * dy;
          if (d2 >= min * min || d2 === 0) continue;
          const d = Math.sqrt(d2);
          const nx = dx / d;
          const ny = dy / d;
          const sobra = (min - d) / 2;
          const aFixa = a === arrastando?.bola;
          const bFixa = b === arrastando?.bola;
          if (!aFixa) {
            a.x -= nx * sobra * (bFixa ? 2 : 1);
            a.y -= ny * sobra * (bFixa ? 2 : 1);
          }
          if (!bFixa) {
            b.x += nx * sobra * (aFixa ? 2 : 1);
            b.y += ny * sobra * (aFixa ? 2 : 1);
          }
          const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (rel > 0) continue;
          const imp = -(1 + 0.82) * rel * 0.5;
          if (!aFixa) {
            a.vx -= imp * nx;
            a.vy -= imp * ny;
          }
          if (!bFixa) {
            b.vx += imp * nx;
            b.vy += imp * ny;
          }
        }
      }
    }

    // ---------- Desenho ----------
    function desenhar() {
      const { w, h } = tamanho.current;
      ctx.clearRect(0, 0, w, h);
      const escuroAgora = escuroRef.current;
      for (const b of bolas.current) {
        // sombra no chão
        const alt = Math.max(0, h - (b.y + b.r));
        ctx.fillStyle = escuroAgora ? "rgba(0,0,0,0.35)" : "rgba(26,29,58,0.12)";
        ctx.beginPath();
        ctx.ellipse(b.x, h - 3, b.r * Math.max(0.3, 1 - alt / 400), 4, 0, 0, Math.PI * 2);
        ctx.fill();

        // bola com brilho
        const g = ctx.createRadialGradient(b.x - b.r * 0.35, b.y - b.r * 0.4, b.r * 0.1, b.x, b.y, b.r);
        g.addColorStop(0, "rgba(255,255,255,0.55)");
        g.addColorStop(0.35, b.cor);
        g.addColorStop(1, b.cor);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(0,0,0,0.12)";
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.arc(b.x, b.y - b.r * 0.15, b.r * 0.9, 0.85 * Math.PI, 0.15 * Math.PI, true);
        ctx.fill();

        // rótulo branco que gira com a bola
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.giro);
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(0, 0, b.r * 0.58, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#1a1d3a";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = `800 ${Math.round(b.r * 0.24)}px "Rubik Variable", sans-serif`;
        ctx.fillText(b.letra, 0, -b.r * 0.27);
        ctx.font = `800 ${Math.round(b.r * 0.5)}px "Rubik Variable", sans-serif`;
        ctx.fillText(String(b.n), 0, b.r * 0.1);
        ctx.restore();
      }
    }

    // ---------- Toque e arraste ----------
    let arrastando: { bola: Bola; id: number; hist: { x: number; y: number; t: number }[] } | null = null;

    function ponto(e: PointerEvent) {
      const c = canvas.getBoundingClientRect();
      return { x: e.clientX - c.left, y: e.clientY - c.top };
    }

    function aoApertar(e: PointerEvent) {
      const p = ponto(e);
      const bola = [...bolas.current].reverse().find((b) => (b.x - p.x) ** 2 + (b.y - p.y) ** 2 <= (b.r * 1.15) ** 2);
      if (bola) {
        arrastando = { bola, id: e.pointerId, hist: [{ ...p, t: performance.now() }] };
        canvas.setPointerCapture(e.pointerId);
        bola.vx = 0;
        bola.vy = 0;
      } else {
        // Toque no vazio: as bolas perto pulam.
        for (const b of bolas.current) {
          const dx = b.x - p.x;
          const dist = Math.hypot(dx, b.y - p.y);
          const forca = Math.max(0, 1 - dist / 260);
          b.vy -= 900 * forca + 250;
          b.vx += Math.sign(dx || 1) * 500 * forca;
        }
      }
      acordar();
    }

    function aoMover(e: PointerEvent) {
      if (!arrastando || e.pointerId !== arrastando.id) return;
      const p = ponto(e);
      const { w, h } = tamanho.current;
      const b = arrastando.bola;
      b.x = Math.min(w - b.r, Math.max(b.r, p.x));
      b.y = Math.min(h - b.r, Math.max(-h, p.y));
      arrastando.hist.push({ ...p, t: performance.now() });
      if (arrastando.hist.length > 6) arrastando.hist.shift();
    }

    function aoSoltar(e: PointerEvent) {
      if (!arrastando || e.pointerId !== arrastando.id) return;
      const hist = arrastando.hist;
      const a = hist[0];
      const z = hist[hist.length - 1];
      const dt = Math.max(16, z.t - a.t) / 1000;
      const lim = 2600;
      arrastando.bola.vx = Math.max(-lim, Math.min(lim, (z.x - a.x) / dt));
      arrastando.bola.vy = Math.max(-lim, Math.min(lim, (z.y - a.y) / dt));
      arrastando = null;
    }

    canvas.addEventListener("pointerdown", aoApertar);
    canvas.addEventListener("pointermove", aoMover);
    canvas.addEventListener("pointerup", aoSoltar);
    canvas.addEventListener("pointercancel", aoSoltar);

    // ---------- Laço ----------
    let quadro = 0;
    let ultimo = performance.now();
    let proximoPulo = ultimo + 3500;

    function laco(agora: number) {
      const dt = Math.min(0.033, (agora - ultimo) / 1000);
      ultimo = agora;
      if (!reduzir) {
        // De tempos em tempos uma bola dá um salto sozinha, como no globo.
        if (agora > proximoPulo && bolas.current.length) {
          const b = bolas.current[Math.floor(Math.random() * bolas.current.length)];
          b.vy -= 950 + Math.random() * 400;
          b.vx += (Math.random() - 0.5) * 500;
          proximoPulo = agora + 2200 + Math.random() * 2200;
        }
        passo(dt / 2);
        passo(dt / 2);
      }
      desenhar();
      quadro = parado.current ? 0 : requestAnimationFrame(laco);
    }

    function acordar() {
      if (reduzir) {
        // Sem animação contínua: aplica alguns passos e redesenha.
        for (let i = 0; i < 90; i++) passo(1 / 60);
        desenhar();
        return;
      }
      if (!quadro && !parado.current) {
        ultimo = performance.now();
        quadro = requestAnimationFrame(laco);
      }
    }

    const observador = new ResizeObserver(() => {
      medir();
      if (reduzir) acordar();
    });
    observador.observe(canvas);
    medir();

    // Só anima quando a tela está visível.
    const visivel = new IntersectionObserver(([e]) => {
      parado.current = !e.isIntersecting || document.hidden;
      if (!parado.current) acordar();
    });
    visivel.observe(canvas);
    const aoMudarAba = () => {
      parado.current = document.hidden;
      if (!parado.current) acordar();
    };
    document.addEventListener("visibilitychange", aoMudarAba);

    // A fonte do rótulo pode chegar depois do primeiro desenho.
    document.fonts?.ready.then(() => desenhar());
    acordar();

    return () => {
      cancelAnimationFrame(quadro);
      observador.disconnect();
      visivel.disconnect();
      document.removeEventListener("visibilitychange", aoMudarAba);
      canvas.removeEventListener("pointerdown", aoApertar);
      canvas.removeEventListener("pointermove", aoMover);
      canvas.removeEventListener("pointerup", aoSoltar);
      canvas.removeEventListener("pointercancel", aoSoltar);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className={`block h-full w-full cursor-grab touch-none select-none active:cursor-grabbing ${className}`}
      role="img"
      aria-label="Bolinhas de bingo coloridas quicando"
    />
  );
});
