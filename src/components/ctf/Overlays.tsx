"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, type ReactNode } from "react";
import { profile } from "@/lib/data";
import { hintsUsed, totalScore, type GameState } from "@/lib/ctf/engine";
import { MAX_SCORE, MISSION_OF, SECTION_ORDER, getMissions, sectionLabel, FLAGS, type MissionId, type SectionId } from "@/lib/ctf/missions";
import { useI18n } from "@/lib/i18n";
import LangToggle from "@/components/LangToggle";
import { ContactSection, ProfileSection, ProjectsSection, SkillsSection, TimelineSection } from "@/components/dossier/Sections";
import { formatDuration } from "./Panels";

/** Fenêtre modale : Échap ferme, le focus va au bouton de fermeture. */
function Modal({ label, onClose, children, className = "" }: { label: string; onClose?: () => void; children: ReactNode; className?: string }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    (closeRef.current ?? boxRef.current)?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && onClose) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      prev?.focus?.({ preventScroll: true });
    };
  }, [onClose]);
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div ref={boxRef} className={`modal ${className}`} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}>
        {onClose && (
          <button ref={closeRef} type="button" className="modal-close" onClick={onClose} aria-label="Fermer / Close">
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden>
              <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        )}
        {children}
      </div>
    </div>
  );
}

export function Briefing({ state, onStart, onRestart }: { state: GameState; onStart: () => void; onRestart: () => void }) {
  const { tr, lang, c } = useI18n();
  const missions = getMissions(lang);
  const resume = state.captured.length > 0 && state.captured.length < 5;
  const finished = state.captured.length === 5;
  const startRef = useRef<HTMLButtonElement>(null);
  useEffect(() => startRef.current?.focus({ preventScroll: true }), []);

  return (
    <div className="briefing">
      <div className="briefing-top">
        <span className="brand">
          <span className="brand-mark" aria-hidden />
          <span>
            yeo<span className="dim">-srv</span>
          </span>
        </span>
        <LangToggle />
      </div>

      <div className="briefing-box">
        <div className="briefing-who">
          <Image src={profile.photo} alt="" width={44} height={44} className="avatar" priority />
          <div>
            <b>{profile.name}</b>
            <span className="dim">
              {c.role} · {tr("Master 1 Cybersécurité et IA, ESATIC", "Master's in Cybersecurity and AI, ESATIC")}
            </span>
          </div>
        </div>

        <p className="eyebrow">{tr("Briefing de mission", "Mission briefing")}</p>
        <h1>
          {tr("Un serveur.", "One server.")}
          <br />
          <span className="accent">{tr("Cinq drapeaux.", "Five flags.")}</span>
        </h1>
        <p className="briefing-lead">
          {tr(
            "Infiltrez le serveur personnel de Yomoyaha. Chaque drapeau capturé déverrouille une partie de son dossier : profil, parcours, projets, compétences et contact.",
            "Break into Yomoyaha's personal server. Each captured flag unlocks part of their file: profile, background, projects, skills and contact."
          )}
        </p>
        <p className="briefing-note dim">
          {tr(
            "Aucune connaissance technique n'est nécessaire : des indices vous guident pas à pas. Comptez cinq à dix minutes.",
            "No technical knowledge needed: hints guide you step by step. Allow five to ten minutes."
          )}
        </p>

        <div className="briefing-actions">
          <button ref={startRef} type="button" className="btn primary large" onClick={onStart}>
            {finished ? tr("Revoir le terminal", "Back to the terminal") : resume ? tr(`Reprendre la mission · ${state.captured.length}/5`, `Resume the mission · ${state.captured.length}/5`) : tr("Lancer la mission", "Start the mission")}
            <span aria-hidden> →</span>
          </button>
          <Link href="/dossier" className="btn large">
            {tr("Mode recruteur : tout voir sans jouer", "Recruiter mode: see it all, no game")}
          </Link>
        </div>
        {(resume || finished) && (
          <button type="button" className="text-btn dim" onClick={onRestart}>
            {tr("Recommencer depuis le début", "Start over from scratch")}
          </button>
        )}

        <ol className="briefing-steps">
          {missions.map((m) => (
            <li key={m.id} className={state.captured.includes(m.id) ? "done" : undefined}>
              <span className="mono">{m.n}</span>
              {m.title}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

const SECTION_VIEW: Record<SectionId, () => ReactNode> = {
  profil: () => <ProfileSection />,
  parcours: () => <TimelineSection />,
  projets: () => <ProjectsSection />,
  competences: () => <SkillsSection />,
  contact: () => <ContactSection />,
};

export function Reader({ section, state, onClose, onGo }: { section: SectionId; state: GameState; onClose: () => void; onGo: (s: SectionId) => void }) {
  const { tr, lang } = useI18n();
  const open = SECTION_ORDER.filter((s) => state.captured.includes(MISSION_OF[s]));
  const i = open.indexOf(section);
  const prev = open[i - 1];
  const next = open[i + 1];
  const View = SECTION_VIEW[section];
  return (
    <Modal label={sectionLabel(section, lang)} onClose={onClose} className="reader">
      <header className="reader-head">
        <span className="eyebrow">
          {tr("Dossier", "File")} · 0{SECTION_ORDER.indexOf(section) + 1}
        </span>
        <h2>{sectionLabel(section, lang)}</h2>
        <span className="mono dim reader-flag">{FLAGS[MISSION_OF[section]]}</span>
      </header>
      <div className="reader-body" key={section}>
        <View />
      </div>
      <footer className="reader-foot">
        {prev ? (
          <button type="button" className="btn small" onClick={() => onGo(prev)}>
            ← {sectionLabel(prev, lang)}
          </button>
        ) : (
          <span />
        )}
        {next ? (
          <button type="button" className="btn small" onClick={() => onGo(next)}>
            {sectionLabel(next, lang)} →
          </button>
        ) : (
          <button type="button" className="btn small" onClick={onClose}>
            {tr("Retour au terminal", "Back to the terminal")}
          </button>
        )}
      </footer>
    </Modal>
  );
}

export function Victory({ state, onClose, onRestart }: { state: GameState; onClose: () => void; onRestart: () => void }) {
  const { tr, lang } = useI18n();
  const duration = state.startedAt && state.finishedAt ? state.finishedAt - state.startedAt : 0;
  const hints = hintsUsed(state);
  const score = totalScore(state);
  const lessons = getMissions(lang).map((m) => m.title);
  return (
    <Modal label={tr("Mission accomplie", "Mission complete")} onClose={onClose} className="victory">
      <p className="eyebrow accent">{tr("Accès root obtenu", "Root access granted")}</p>
      <h2>{tr("Mission accomplie.", "Mission complete.")}</h2>
      <p className="victory-lead">
        {tr(
          "Vous avez capturé les cinq drapeaux et ouvert tout le dossier. En chemin, vous avez pratiqué des bases que Yomoyaha étudie en Master Cybersécurité et IA.",
          "You captured all five flags and opened the whole file. Along the way you practised basics Yomoyaha studies in their Master's in Cybersecurity and AI."
        )}
      </p>
      <dl className="victory-stats">
        <div>
          <dt>{tr("Temps", "Time")}</dt>
          <dd className="mono">{formatDuration(duration)}</dd>
        </div>
        <div>
          <dt>{tr("Indices", "Hints")}</dt>
          <dd className="mono">{hints}</dd>
        </div>
        <div>
          <dt>Score</dt>
          <dd className="mono">
            {score}
            <span className="dim">/{MAX_SCORE}</span>
          </dd>
        </div>
      </dl>
      <p className="victory-skills dim">{lessons.join(" · ")}</p>
      <div className="victory-actions">
        <a className="btn primary" href={`mailto:${profile.email}`}>
          {tr("Écrire à Yomoyaha", "Email Yomoyaha")}
        </a>
        <Link className="btn" href="/dossier">
          {tr("Dossier complet", "Full file")}
        </Link>
        <Link className="btn" href="/cv">
          {tr("CV à imprimer", "Printable CV")}
        </Link>
      </div>
      <button type="button" className="text-btn dim" onClick={onRestart}>
        {tr("Rejouer depuis le début", "Play again from scratch")}
      </button>
    </Modal>
  );
}

export function Toast({ mission }: { mission: MissionId }) {
  const { tr, lang } = useI18n();
  const m = getMissions(lang).find((x) => x.id === mission)!;
  return (
    <div className="toast" role="status">
      <span className="toast-flag" aria-hidden>
        <svg viewBox="0 0 16 16" width="14" height="14">
          <path d="M3 14V2.5M3 3h8l-1.5 3L11 9H3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      </span>
      <div>
        <b>{tr("Drapeau capturé", "Flag captured")}</b>
        <span>
          {m.n} · {m.title} — {tr(`section « ${sectionLabel(m.section, lang)} » déverrouillée`, `“${sectionLabel(m.section, lang)}” section unlocked`)}
        </span>
      </div>
    </div>
  );
}
