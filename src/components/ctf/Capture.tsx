"use client";

import { useEffect, useRef } from "react";
import { BONUS_FLAG, MISSION_ORDER, FLAGS, getMissions, sectionLabel, type MissionId } from "@/lib/ctf/missions";
import { useI18n } from "@/lib/i18n";

const GLYPHS = "01ABCDEF{}#$%&YEO";

/** Séquence plein écran quand un drapeau tombe : éclat de caractères, tampon, section déverrouillée. */
export default function Capture({ mission, onDone }: { mission: MissionId | "bonus"; onDone: () => void }) {
  const { tr, lang } = useI18n();
  const bonus = mission === "bonus";
  const m = bonus ? null : getMissions(lang).find((x) => x.id === mission)!;
  const idx = bonus ? 0 : MISSION_ORDER.indexOf(mission) + 1;
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const id = window.setTimeout(onDone, 2600);
    const onKey = () => onDone();
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener("keydown", onKey);
    };
  }, [onDone]);

  useEffect(() => {
    const cv = canvas.current;
    if (!cv || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const g = cv.getContext("2d")!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = window.innerWidth;
    const h = window.innerHeight;
    cv.width = w * dpr;
    cv.height = h * dpr;
    g.scale(dpr, dpr);
    const parts = Array.from({ length: 140 }, () => {
      const a = Math.random() * Math.PI * 2;
      const s = 2 + Math.random() * 9;
      return { x: w / 2, y: h / 2, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 2, ch: GLYPHS[Math.floor(Math.random() * GLYPHS.length)], life: 1, size: 10 + Math.random() * 10 };
    });
    let raf = 0;
    const step = () => {
      g.clearRect(0, 0, w, h);
      let alive = 0;
      for (const p of parts) {
        if (p.life <= 0) continue;
        alive++;
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.97;
        p.vy = p.vy * 0.97 + 0.12;
        p.life -= 0.011;
        g.fillStyle = `rgba(${bonus ? "232,176,75" : "61,220,151"},${Math.max(0, p.life)})`;
        g.font = `500 ${p.size}px ui-monospace, Consolas, monospace`;
        g.fillText(p.ch, p.x, p.y);
      }
      if (alive) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [bonus]);

  return (
    <div className={`capture${bonus ? " bonus" : ""}`} role="status" aria-live="assertive" onClick={onDone}>
      <canvas ref={canvas} className="capture-fx" aria-hidden />
      <div className="capture-ring" aria-hidden />
      <div className="capture-box">
        <span className="capture-count mono">{bonus ? tr("HORS MISSION", "OFF MISSION") : `${String(idx).padStart(2, "0")} / 05`}</span>
        <p className="capture-title" translate="no">
          {bonus ? tr("DRAPEAU BONUS", "BONUS FLAG") : tr("DRAPEAU CAPTURÉ", "FLAG CAPTURED")}
        </p>
        <p className="capture-flag mono" translate="no">
          {bonus ? BONUS_FLAG : FLAGS[mission as MissionId]}
        </p>
        <p className="capture-unlock">
          {m ? (
            <>
              {m.title} · {tr("section", "section")} <b>{sectionLabel(m.section, lang)}</b> {tr("déverrouillée", "unlocked")}
            </>
          ) : (
            tr("Vous avez trouvé les coulisses. La curiosité est une compétence.", "You found the backstage. Curiosity is a skill.")
          )}
        </p>
        <div className="capture-meter" aria-hidden hidden={bonus}>
          {MISSION_ORDER.map((id, i) => (
            <i key={id} className={i < idx ? "on" : undefined} style={{ animationDelay: `${0.25 + i * 0.08}s` }} />
          ))}
        </div>
      </div>
    </div>
  );
}
