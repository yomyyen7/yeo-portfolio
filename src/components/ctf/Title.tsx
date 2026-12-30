"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { profile } from "@/lib/data";
import type { GameState } from "@/lib/ctf/engine";
import { HOST, HOST_IP } from "@/lib/ctf/fs";
import { getMissions, sectionLabel } from "@/lib/ctf/missions";
import { useI18n } from "@/lib/i18n";
import { sfx } from "@/lib/sound";
import LangToggle from "@/components/LangToggle";
import Globe from "./Globe";
import PixelPhoto from "./PixelPhoto";
import { Scramble } from "./Panels";
import SoundToggle from "./SoundToggle";

/** Écran titre : globe, séquence de démarrage, fiche de la cible et carte des missions. */
export default function Title({ state, onStart, onRestart }: { state: GameState; onStart: () => void; onRestart: () => void }) {
  const { tr, lang, c } = useI18n();
  const missions = getMissions(lang);
  const n = state.captured.length;
  const resume = n > 0 && n < 5;
  const finished = n === 5;
  const [boot, setBoot] = useState(0);
  const [launching, setLaunching] = useState(false);
  const [pct, setPct] = useState(0);
  const startRef = useRef<HTMLButtonElement>(null);

  const log = [
    tr(`[ ok ] résolution de ${HOST} → ${HOST_IP}`, `[ ok ] resolving ${HOST} → ${HOST_IP}`),
    tr("[ ok ] tunnel chiffré établi", "[ ok ] encrypted tunnel up"),
    tr("[ .. ] 5 drapeaux détectés sur la cible", "[ .. ] 5 flags detected on target"),
    tr(`[ ok ] dossier « ${profile.name} » localisé`, `[ ok ] file “${profile.name}” located`),
    tr("[ !! ] en attente de l'opérateur", "[ !! ] awaiting operator"),
  ];

  useEffect(() => {
    startRef.current?.focus({ preventScroll: true });
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setBoot(log.length);
      return;
    }
    const ids = log.map((_, i) => window.setTimeout(() => setBoot(i + 1), 350 + i * 260));
    return () => ids.forEach(window.clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const launch = () => {
    if (launching) return;
    sfx.boot();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return onStart();
    setLaunching(true);
    const t0 = performance.now();
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / 1300);
      setPct(Math.round(k * 100));
      if (k < 1) requestAnimationFrame(tick);
      else window.setTimeout(onStart, 220);
    };
    requestAnimationFrame(tick);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" && !(e.target instanceof HTMLButtonElement) && !(e.target instanceof HTMLAnchorElement)) launch();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const cta = finished
    ? tr("Retourner sur le serveur", "Back to the server")
    : resume
      ? tr(`Reprendre l'infiltration · ${n}/5`, `Resume the breach · ${n}/5`)
      : tr("Lancer l'infiltration", "Start the breach");

  return (
    <div className={`title${launching ? " launching" : ""}`}>
      <div className="title-noise" aria-hidden />
      <header className="title-top">
        <span className="brand" translate="no">
          <span className="brand-mark" aria-hidden />
          <span>
            {tr("OPÉRATION", "OPERATION")} <span className="accent">YEO</span>
          </span>
        </span>
        <span className="title-status hide-sm">
          <span className="dot ok pulse" aria-hidden /> {tr("liaison sécurisée", "secure link")} · {HOST_IP}
        </span>
        <div className="top-actions">
          <SoundToggle />
          <LangToggle />
        </div>
      </header>

      <div className="title-main">
        <div className="title-left">
          <pre className="title-log" aria-hidden translate="no">
            {log.slice(0, boot).map((l) => (
              <span key={l} className={l.includes("!!") ? "warn" : l.includes("..") ? "info" : undefined}>
                {l}
                {"\n"}
              </span>
            ))}
            {boot < log.length && <span className="caret">▍</span>}
          </pre>

          <p className="eyebrow accent">{tr("Mission de recrutement · niveau débutant", "Recruitment mission · beginner level")}</p>
          <h1 className="title-h1" translate="no" aria-label={tr("Opération YEO", "Operation YEO")}>
            <span className="glitch" data-text={tr("OPÉRATION", "OPERATION")} aria-hidden>
              <Scramble text={tr("OPÉRATION", "OPERATION")} play />
            </span>
            <span className="glitch big" data-text="YEO" aria-hidden>
              YEO
            </span>
          </h1>
          <p className="title-tag">
            {tr("Un serveur. Cinq drapeaux. ", "One server. Five flags. ")}
            <span className="accent">{tr("Un développeur à découvrir.", "One developer to uncover.")}</span>
          </p>
          <p className="title-pitch">
            {tr(
              `Infiltrez le serveur de ${profile.firstName}, ${c.role.toLowerCase()} en Master Cybersécurité et IA. Chaque drapeau capturé déverrouille une partie de son dossier et rend sa photo un peu plus nette.`,
              `Break into the server of ${profile.firstName}, a ${c.role.toLowerCase()} studying for a Master's in Cybersecurity and AI. Each flag you capture unlocks part of their file and sharpens their photo.`
            )}
          </p>

          <div className="title-cta">
            <button ref={startRef} type="button" className="btn primary large title-go" onClick={launch} onMouseEnter={sfx.hover}>
              <span className="title-go-glow" aria-hidden />
              {cta}
              <kbd>{tr("Entrée", "Enter")}</kbd>
            </button>
            <Link href="/dossier" className="btn large ghost" onMouseEnter={sfx.hover}>
              {tr("Mode recruteur", "Recruiter mode")}
              <span className="dim">· {tr("sans jouer", "no game")}</span>
            </Link>
          </div>
          <ul className="title-facts">
            <li>{tr("5 à 10 minutes", "5 to 10 minutes")}</li>
            <li>{tr("Aucune compétence requise", "No skills required")}</li>
            <li>{tr("Indices à chaque étape", "Hints at every step")}</li>
            {(resume || finished) && (
              <li>
                <button type="button" className="text-btn" onClick={onRestart}>
                  {tr("Recommencer", "Start over")}
                </button>
              </li>
            )}
          </ul>
        </div>

        <div className="title-right">
          <Globe captured={n} label={HOST} />
          <div className="target-card">
            <div className="target-photo">
              <PixelPhoto src={profile.photo} level={n} alt={tr(`Photo de ${profile.name}, révélée à ${n * 20} %`, `Photo of ${profile.name}, ${n * 20}% revealed`)} />
              <span className="target-scan" aria-hidden />
            </div>
            <div className="target-info">
              <span className="eyebrow">{tr("Cible", "Target")}</span>
              <b translate="no">{n >= 1 ? profile.name : "██████ ███"}</b>
              <span className="dim">{n >= 1 ? c.role : tr("identité inconnue", "identity unknown")}</span>
              <div className="target-bar" aria-hidden>
                <i style={{ width: `${n * 20}%` }} />
              </div>
              <span className="mono target-pct">
                {tr("identification", "identification")} {n * 20}%
              </span>
            </div>
          </div>
        </div>
      </div>

      <ol className="route" aria-label={tr("Les cinq missions", "The five missions")}>
        {missions.map((m, i) => {
          const done = state.captured.includes(m.id);
          const next = !done && missions.slice(0, i).every((x) => state.captured.includes(x.id));
          return (
            <li key={m.id} className={done ? "done" : next ? "next" : undefined}>
              <span className="route-node" aria-hidden>
                {done ? "✓" : m.n}
              </span>
              <span className="route-txt">
                <b>{m.title}</b>
                <small>
                  {done ? tr("déverrouille", "unlocks") : tr("déverrouillera", "will unlock")} · {sectionLabel(m.section, lang)}
                </small>
              </span>
            </li>
          );
        })}
      </ol>

      {launching && (
        <div className="launch" role="status" aria-live="polite">
          <div className="launch-box">
            <span className="mono accent">
              {tr("connexion à", "connecting to")} {HOST}
            </span>
            <div className="launch-bar">
              <i style={{ width: `${pct}%` }} />
            </div>
            <span className="mono dim">
              {pct < 35 ? tr("négociation du tunnel…", "negotiating tunnel…") : pct < 75 ? tr("contournement du pare-feu…", "bypassing firewall…") : pct < 100 ? tr("ouverture du shell…", "opening shell…") : tr("accès accordé", "access granted")} {pct}%
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
