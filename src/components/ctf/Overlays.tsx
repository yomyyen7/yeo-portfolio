"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { profile } from "@/lib/data";
import { hintsUsed, totalScore, type GameState } from "@/lib/ctf/engine";
import { MAX_SCORE, MISSION_OF, SECTION_ORDER, getMissions, sectionLabel, FLAGS, type SectionId } from "@/lib/ctf/missions";
import { useI18n } from "@/lib/i18n";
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
  const [copied, setCopied] = useState(false);
  const time = formatDuration(duration);
  const subject = tr(`Opération YEO : 5/5 drapeaux en ${time}`, `Operation YEO: 5/5 flags in ${time}`);
  const body = tr(
    `Bonjour Yomoyaha,\n\nJ'ai terminé Opération YEO : ${score}/${MAX_SCORE} points en ${time}, avec ${hints} indice(s)${state.bonus ? ", et j'ai trouvé le drapeau bonus" : ""}.\n\n`,
    `Hello Yomoyaha,\n\nI finished Operation YEO: ${score}/${MAX_SCORE} points in ${time}, with ${hints} hint(s)${state.bonus ? ", and I found the bonus flag" : ""}.\n\n`
  );
  const mailto = `mailto:${profile.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  const share = tr(
    `J'ai infiltré le serveur de Yomoyaha Yeo en ${time} : ${score}/${MAX_SCORE} points. À vous de jouer : ${profile.site}`,
    `I broke into Yomoyaha Yeo's server in ${time}: ${score}/${MAX_SCORE} points. Your turn: ${profile.site}`
  );
  const copyShare = () =>
    navigator.clipboard?.writeText(share).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    });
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
      <p className={`victory-bonus${state.bonus ? " found" : ""}`}>
        {state.bonus
          ? tr("Drapeau bonus trouvé : vous avez visité les coulisses.", "Bonus flag found: you visited the backstage.")
          : tr("Un drapeau bonus vous a échappé. Indice : les sites web ont souvent un robots.txt.", "A bonus flag slipped past you. Hint: websites often have a robots.txt.")}
      </p>
      <div className="victory-actions">
        <a className="btn primary" href={mailto}>
          {tr("Écrire à Yomoyaha avec mon score", "Email Yomoyaha with my score")}
        </a>
        <button type="button" className="btn" onClick={copyShare} aria-live="polite">
          {copied ? tr("Texte copié", "Text copied") : tr("Copier mon résultat", "Copy my result")}
        </button>
        <Link className="btn" href="/dossier">
          {tr("Dossier complet", "Full file")}
        </Link>
      </div>
      <button type="button" className="text-btn dim" onClick={onRestart}>
        {tr("Rejouer depuis le début", "Play again from scratch")}
      </button>
    </Modal>
  );
}
