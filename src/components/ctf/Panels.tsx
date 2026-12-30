"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { profile } from "@/lib/data";
import { activeMission, hintsUsed, type GameState } from "@/lib/ctf/engine";
import { MISSION_OF, SECTION_ORDER, getMissions, missionScore, sectionLabel, type SectionId } from "@/lib/ctf/missions";
import { useI18n } from "@/lib/i18n";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&@";

/** Texte qui se « déchiffre » lettre par lettre quand play passe à vrai. */
export function Scramble({ text, play }: { text: string; play: boolean }) {
  const [out, setOut] = useState(text);
  useEffect(() => {
    if (!play || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setOut(text);
      return;
    }
    let frame = 0;
    const total = 20;
    const id = window.setInterval(() => {
      frame++;
      const shown = Math.floor((text.length * frame) / total);
      setOut(
        text
          .split("")
          .map((ch, i) => (i < shown || ch === " " ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]))
          .join("")
      );
      if (frame >= total) {
        window.clearInterval(id);
        setOut(text);
      }
    }, 38);
    return () => window.clearInterval(id);
  }, [text, play]);
  return <>{out}</>;
}

export function formatDuration(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function Timer({ state }: { state: GameState }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!state.startedAt || state.finishedAt) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [state.startedAt, state.finishedAt]);
  const ms = state.startedAt ? (state.finishedAt ?? now) - state.startedAt : 0;
  return <>{formatDuration(ms)}</>;
}

export function FlagMeter({ state }: { state: GameState }) {
  const { tr, lang } = useI18n();
  const missions = getMissions(lang);
  return (
    <div className="meter" role="img" aria-label={tr(`${state.captured.length} drapeaux sur 5`, `${state.captured.length} of 5 flags`)}>
      {missions.map((m) => (
        <i key={m.id} className={state.captured.includes(m.id) ? "on" : m.id === activeMission(state) ? "next" : undefined} />
      ))}
    </div>
  );
}

export function MissionPanel({ state, onHint }: { state: GameState; onHint: () => void }) {
  const { tr, lang } = useI18n();
  const missions = getMissions(lang);
  const active = activeMission(state);
  const current = missions.find((m) => m.id === active);
  const used = active ? (state.hints[active] ?? 0) : 0;

  return (
    <div className="panel">
      <div className="panel-head">
        <h2>{tr("Missions", "Missions")}</h2>
        <span className="mono dim">{state.captured.length}/5</span>
      </div>

      <ol className="steps">
        {missions.map((m) => {
          const done = state.captured.includes(m.id);
          const on = m.id === active;
          return (
            <li key={m.id} className={done ? "done" : on ? "on" : undefined}>
              <span className="step-mark" aria-hidden>
                {done ? (
                  <svg viewBox="0 0 16 16" width="12" height="12">
                    <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                ) : (
                  m.n
                )}
              </span>
              <div>
                <b>
                  {m.title}
                  <span className="sr-only">{done ? tr(" (terminée)", " (done)") : on ? tr(" (en cours)", " (current)") : ""}</span>
                </b>
                <p>{done ? m.lesson : m.objective}</p>
                {done && (
                  <span className="step-points mono">
                    +{missionScore(state.hints[m.id] ?? 0)} pts
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      {current ? (
        <div className="objective">
          <span className="eyebrow">
            {tr("Objectif en cours", "Current objective")} · {current.n}
          </span>
          <p>{current.objective}</p>
          <button type="button" className="btn small" onClick={onHint}>
            {used >= current.hints.length
              ? tr("Revoir le dernier indice", "Show the last hint again")
              : tr(`Indice ${used + 1}/${current.hints.length} (−50 pts)`, `Hint ${used + 1}/${current.hints.length} (−50 pts)`)}
          </button>
        </div>
      ) : (
        <div className="objective done">
          <span className="eyebrow">{tr("Mission accomplie", "Mission complete")}</span>
          <p>{tr(`Cinq drapeaux, ${hintsUsed(state)} indice(s) utilisé(s).`, `Five flags, ${hintsUsed(state)} hint(s) used.`)}</p>
        </div>
      )}
    </div>
  );
}

export function IntelPanel({ state, onOpen, fresh }: { state: GameState; onOpen: (s: SectionId) => void; fresh: SectionId | null }) {
  const { tr, lang, c } = useI18n();
  const missions = getMissions(lang);
  const unlocked = (s: SectionId) => state.captured.includes(MISSION_OF[s]);
  const skillCount = c.skills.reduce((n, g) => n + g.items.length, 0);
  const preview: Record<SectionId, string> = {
    profil: `${c.role} · ${c.status}`,
    parcours: tr(`${c.events.length} étapes, de 2023 à aujourd'hui`, `${c.events.length} milestones, from 2023 to today`),
    projets: `${c.projects.length} ${tr("projets", "projects")} · ${c.projects
      .slice(0, 3)
      .map((p) => p.name)
      .join(", ")}…`,
    competences: tr(`${skillCount} technologies, dont Next.js, NestJS et Django`, `${skillCount} technologies, including Next.js, NestJS and Django`),
    contact: profile.email,
  };

  return (
    <div className="panel">
      <div className="panel-head">
        <h2>{tr("Dossier", "File")}</h2>
        <span className="mono dim">
          {SECTION_ORDER.filter(unlocked).length}/5 {tr("ouvertes", "open")}
        </span>
      </div>
      <ul className="intel">
        {SECTION_ORDER.map((s, i) => {
          const open = unlocked(s);
          const m = missions.find((x) => x.id === MISSION_OF[s])!;
          return (
            <li key={s}>
              <button
                type="button"
                className={`intel-card${open ? " open" : ""}${fresh === s ? " fresh" : ""}`}
                onClick={() => open && onOpen(s)}
                aria-disabled={!open}
                aria-label={open ? tr(`Lire la section ${sectionLabel(s, lang)}`, `Read the ${sectionLabel(s, lang)} section`) : tr(`${sectionLabel(s, lang)} : verrouillée`, `${sectionLabel(s, lang)}: locked`)}
              >
                <span className="intel-top">
                  <span className="mono dim">0{i + 1}</span>
                  <b translate="no">{open ? <Scramble text={sectionLabel(s, lang)} play={fresh === s} /> : sectionLabel(s, lang)}</b>
                  <span className={`intel-state mono${open ? " ok" : ""}`}>{open ? tr("ouvert", "open") : tr("verrouillé", "locked")}</span>
                </span>
                {open ? (
                  <span className="intel-preview">{preview[s]}</span>
                ) : (
                  <span className="redacted" aria-hidden>
                    <i style={{ width: "72%" }} />
                    <i style={{ width: "48%" }} />
                  </span>
                )}
                <span className="intel-foot dim">
                  {open ? tr("Lire la section →", "Read section →") : tr(`Mission ${m.n} · ${m.title}`, `Mission ${m.n} · ${m.title}`)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="intel-skip">
        <p className="dim">{tr("Pas le temps de jouer ?", "No time to play?")}</p>
        <Link href="/dossier" className="link">
          {tr("Tout voir en mode recruteur →", "See everything in recruiter mode →")}
        </Link>
      </div>
    </div>
  );
}
