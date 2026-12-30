"use client";

import { useEffect, useRef } from "react";

type P3 = [number, number, number];

/** Pseudo-continents : un bruit doux sur la sphère, pour dessiner des terres en points. */
function land(lat: number, lon: number) {
  const v =
    Math.sin(lon * 2.1 + 0.6) * Math.cos(lat * 2.6) +
    0.6 * Math.sin(lon * 4.3 - lat * 2.2 + 1.3) +
    0.35 * Math.cos(lon * 7.1 + lat * 5.3) +
    0.25 * Math.sin(lat * 9 + 2);
  return v > 0.2 && Math.abs(lat) < 1.3;
}

function toXYZ(lat: number, lon: number): P3 {
  return [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)];
}

function slerp(a: P3, b: P3, t: number, lift: number): P3 {
  const dot = Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
  const om = Math.acos(dot) || 1e-6;
  const s = Math.sin(om);
  const k1 = Math.sin((1 - t) * om) / s;
  const k2 = Math.sin(t * om) / s;
  const h = 1 + lift * Math.sin(Math.PI * t);
  return [(a[0] * k1 + b[0] * k2) * h, (a[1] * k1 + b[1] * k2) * h, (a[2] * k1 + b[2] * k2) * h];
}

/** Globe en points qui tourne, avec des serveurs, des liaisons et la cible « yeo-srv ». */
export default function Globe({ captured = 0, label = "yeo-srv" }: { captured?: number; label?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const capRef = useRef(captured);
  capRef.current = captured;

  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    const g = cv.getContext("2d");
    if (!g) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Points de la sphère (spirale de Fibonacci), gardés seulement sur les « terres ».
    const dots: P3[] = [];
    const N = 9000;
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2;
      const lat = Math.asin(y);
      const lon = (i * Math.PI * (3 - Math.sqrt(5))) % (Math.PI * 2);
      if (land(lat, lon)) dots.push(toXYZ(lat, lon));
    }
    // Serveurs : quelques points remarquables, la cible en premier.
    const seed = [
      [0.12, 0.3],
      [0.8, -1.2],
      [0.55, 1.4],
      [-0.4, 2.3],
      [0.95, 2.9],
      [-0.7, -0.6],
      [0.3, -2.4],
      [-0.2, 0.95],
      [0.6, 0.15],
      [-0.9, 1.9],
    ];
    const nodes: P3[] = seed.map(([la, lo]) => toXYZ(la, lo));
    const target = nodes[0];
    const links = nodes.slice(1).map((n, i) => ({ a: n, b: i % 3 === 2 ? nodes[(i + 3) % nodes.length] : target, off: Math.random(), speed: 0.12 + Math.random() * 0.12 }));

    let w = 0;
    let h = 0;
    let dpr = 1;
    const resize = () => {
      const r = cv.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = r.width;
      h = r.height;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(cv);

    let tiltX = 0.32;
    let tiltY = 0;
    let wantX = 0.32;
    let wantY = 0;
    const onMove = (e: PointerEvent) => {
      wantY = (e.clientX / window.innerWidth - 0.5) * 0.6;
      wantX = 0.32 + (e.clientY / window.innerHeight - 0.5) * 0.35;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    let raf = 0;
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(cv);
    const t0 = performance.now();

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!visible) return;
      const t = (now - t0) / 1000;
      tiltX += (wantX - tiltX) * 0.04;
      tiltY += (wantY - tiltY) * 0.04;
      const rot = (reduce ? 0 : t * 0.12) + tiltY - 0.3;
      const cr = Math.cos(rot);
      const sr = Math.sin(rot);
      const ct = Math.cos(tiltX);
      const st = Math.sin(tiltX);
      const R = Math.min(w, h) * 0.45;
      const cx = w / 2;
      const cy = h / 2;
      const proj = (p: P3): [number, number, number] => {
        const x = p[0] * cr + p[2] * sr;
        const z0 = -p[0] * sr + p[2] * cr;
        const y = p[1] * ct - z0 * st;
        const z = p[1] * st + z0 * ct;
        return [cx + x * R, cy - y * R, z];
      };

      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);

      // Halo et contour
      const halo = g.createRadialGradient(cx, cy, R * 0.85, cx, cy, R * 1.35);
      halo.addColorStop(0, "rgba(61,220,151,0.10)");
      halo.addColorStop(1, "rgba(61,220,151,0)");
      g.fillStyle = halo;
      g.beginPath();
      g.arc(cx, cy, R * 1.35, 0, Math.PI * 2);
      g.fill();
      const body = g.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
      body.addColorStop(0, "rgba(30,40,46,0.55)");
      body.addColorStop(1, "rgba(9,12,15,0.9)");
      g.fillStyle = body;
      g.beginPath();
      g.arc(cx, cy, R, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = "rgba(61,220,151,0.18)";
      g.lineWidth = 1;
      g.stroke();

      // Méridiens discrets
      g.strokeStyle = "rgba(138,147,162,0.06)";
      for (let m = 0; m < 6; m++) {
        g.beginPath();
        for (let k = 0; k <= 40; k++) {
          const [x, y, z] = proj(toXYZ(-Math.PI / 2 + (k / 40) * Math.PI, (m / 6) * Math.PI));
          if (z < 0) {
            g.moveTo(x, y);
            continue;
          }
          if (k === 0) g.moveTo(x, y);
          else g.lineTo(x, y);
        }
        g.stroke();
      }

      // Terres en points
      for (const d of dots) {
        const [x, y, z] = proj(d);
        if (z < -0.05) continue;
        const a = 0.15 + 0.6 * z;
        g.fillStyle = `rgba(160,175,190,${a})`;
        g.fillRect(x - 0.7, y - 0.7, 1.4, 1.4);
      }

      // Liaisons et paquets
      const cap = capRef.current;
      links.forEach((l, i) => {
        const hot = i < cap * 2;
        g.beginPath();
        let started = false;
        for (let k = 0; k <= 32; k++) {
          const [x, y, z] = proj(slerp(l.a, l.b, k / 32, 0.18));
          if (z < -0.1) {
            started = false;
            continue;
          }
          if (!started) {
            g.moveTo(x, y);
            started = true;
          } else g.lineTo(x, y);
        }
        g.strokeStyle = hot ? "rgba(61,220,151,0.45)" : "rgba(121,174,252,0.22)";
        g.lineWidth = hot ? 1.3 : 1;
        g.stroke();
        const pt = (l.off + t * l.speed) % 1;
        const [px, py, pz] = proj(slerp(l.a, l.b, pt, 0.18));
        if (pz > -0.1) {
          g.fillStyle = hot ? "#3ddc97" : "#79aefc";
          g.shadowColor = g.fillStyle;
          g.shadowBlur = 8;
          g.beginPath();
          g.arc(px, py, 2, 0, Math.PI * 2);
          g.fill();
          g.shadowBlur = 0;
        }
      });

      // Serveurs
      nodes.forEach((n, i) => {
        const [x, y, z] = proj(n);
        if (z < 0) return;
        if (i === 0) return;
        g.fillStyle = `rgba(121,174,252,${0.4 + 0.6 * z})`;
        g.beginPath();
        g.arc(x, y, 2.4, 0, Math.PI * 2);
        g.fill();
      });

      // La cible
      const [tx, ty, tz] = proj(target);
      if (tz > -0.15) {
        const done = cap >= 5;
        const col = done ? "61,220,151" : "232,176,75";
        const pulse = (t * 0.8) % 1;
        g.strokeStyle = `rgba(${col},${(1 - pulse) * 0.8})`;
        g.lineWidth = 1.4;
        g.beginPath();
        g.arc(tx, ty, 5 + pulse * 26, 0, Math.PI * 2);
        g.stroke();
        g.fillStyle = `rgb(${col})`;
        g.shadowColor = `rgb(${col})`;
        g.shadowBlur = 14;
        g.beginPath();
        g.arc(tx, ty, 4.5, 0, Math.PI * 2);
        g.fill();
        g.shadowBlur = 0;
        // Réticule
        g.strokeStyle = `rgba(${col},0.9)`;
        g.lineWidth = 1;
        const s = 14;
        g.beginPath();
        g.moveTo(tx - s - 6, ty);
        g.lineTo(tx - s, ty);
        g.moveTo(tx + s, ty);
        g.lineTo(tx + s + 6, ty);
        g.moveTo(tx, ty - s - 6);
        g.lineTo(tx, ty - s);
        g.moveTo(tx, ty + s);
        g.lineTo(tx, ty + s + 6);
        g.stroke();
        // Étiquette
        g.font = "500 11px ui-monospace, Consolas, monospace";
        const text = `${label} · ${done ? "ROOT" : `${cap}/5`}`;
        const tw = g.measureText(text).width;
        const left = tx + 22 + tw + 16 > w;
        const lx = left ? tx - 22 - tw - 14 : tx + 22;
        const ly = ty - 30;
        g.beginPath();
        g.moveTo(tx + (left ? -6 : 6), ty - 6);
        g.lineTo(left ? lx + tw + 14 : lx, ly + 9);
        g.stroke();
        g.fillStyle = "rgba(11,13,16,0.85)";
        g.fillRect(lx, ly, tw + 14, 19);
        g.strokeRect(lx + 0.5, ly + 0.5, tw + 13, 18);
        g.fillStyle = `rgb(${col})`;
        g.fillText(text, lx + 7, ly + 13);
      }
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
    };
  }, [label]);

  return <canvas ref={canvas} className="globe" aria-hidden />;
}
