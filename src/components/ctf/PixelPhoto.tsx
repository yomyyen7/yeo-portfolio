"use client";

import { useEffect, useRef } from "react";

/**
 * Photo pixelisée qui se précise à chaque drapeau : à 0/5 on devine une silhouette,
 * à 5/5 l'image est nette.
 */
export default function PixelPhoto({ src, level, alt }: { src: string; level: number; alt: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const shown = useRef<number | null>(null);

  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    const g = cv.getContext("2d");
    if (!g) return;
    const img = new Image();
    img.src = src;
    let raf = 0;

    const draw = (lv: number) => {
      const size = cv.width;
      const b = lv >= 4.98 ? 0 : Math.round(6 * Math.pow(44 / 6, lv / 4));
      g.imageSmoothingEnabled = b === 0;
      g.clearRect(0, 0, size, size);
      if (!b) {
        g.drawImage(img, 0, 0, size, size);
        return;
      }
      const off = document.createElement("canvas");
      off.width = off.height = b;
      const o = off.getContext("2d")!;
      o.drawImage(img, 0, 0, b, b);
      g.drawImage(off, 0, 0, b, b, 0, 0, size, size);
      // Teinte « vision nocturne » tant que le dossier n'est pas ouvert
      g.globalCompositeOperation = "color";
      g.fillStyle = `rgba(61,220,151,${0.55 * (1 - lv / 5)})`;
      g.fillRect(0, 0, size, size);
      g.globalCompositeOperation = "source-over";
    };

    const go = () => {
      const from = shown.current ?? level;
      const start = performance.now();
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const step = (t: number) => {
        const k = reduce ? 1 : Math.min(1, (t - start) / 1100);
        const lv = from + (level - from) * (1 - Math.pow(1 - k, 3));
        draw(lv);
        if (k < 1) raf = requestAnimationFrame(step);
        else shown.current = level;
      };
      raf = requestAnimationFrame(step);
    };
    if (img.complete) go();
    else img.onload = go;
    return () => cancelAnimationFrame(raf);
  }, [src, level]);

  return <canvas ref={canvas} width={320} height={320} className="pixel-photo" role="img" aria-label={alt} />;
}
