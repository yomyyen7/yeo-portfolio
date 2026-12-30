"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { profile } from "@/lib/data";
import { useI18n } from "@/lib/i18n";
import { useCaptured } from "@/lib/ctf/progress";
import LangToggle from "@/components/LangToggle";
import Palette, { type Action } from "./Palette";
import { Icon, useCopy, useSpotlight } from "./ui";

export function useChapters() {
  const { tr } = useI18n();
  return [
    { href: "/dossier", label: tr("Profil", "Profile"), n: "01" },
    { href: "/dossier/projets", label: tr("Projets", "Projects"), n: "02" },
    { href: "/dossier/parcours", label: tr("Parcours", "Background"), n: "03" },
    { href: "/dossier/competences", label: tr("Compétences", "Skills"), n: "04" },
    { href: "/dossier/contact", label: "Contact", n: "05" },
  ];
}

const isActive = (path: string, href: string) => (href === "/dossier" ? path === "/dossier" : path.startsWith(href));

/** Progression de la mission, rappelée dans toutes les pages du dossier. */
export function MissionChip() {
  const { tr } = useI18n();
  const captured = useCaptured();
  const n = captured?.length ?? 0;
  return (
    <Link href="/" className="rx-mission" title={tr("Reprendre la mission", "Back to the mission")}>
      <span className="rx-mission-meter" aria-hidden>
        {[0, 1, 2, 3, 4].map((i) => (
          <i key={i} className={i < n ? "on" : undefined} />
        ))}
      </span>
      <span className="hide-sm">
        {captured === null ? tr("Mission", "Mission") : n === 5 ? tr("Mission accomplie", "Mission complete") : n ? tr(`Mission ${n}/5`, `Mission ${n}/5`) : tr("Jouer la mission", "Play the mission")}
      </span>
      <span className="only-sm">{n}/5</span>
    </Link>
  );
}

export default function Shell({ children }: { children: ReactNode }) {
  const { c, tr } = useI18n();
  const path = usePathname();
  const router = useRouter();
  const chapters = useChapters();
  const [palette, setPalette] = useState(false);
  const [progress, setProgress] = useState(0);
  const [, copy] = useCopy();
  useSpotlight();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPalette((p) => !p);
      }
    };
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(1, window.scrollY / max) : 0);
    };
    onScroll();
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll);
    };
  }, [path]);

  const actions: Action[] = [
    ...chapters.map((ch) => ({ id: `go-${ch.href}`, label: ch.label, group: tr("Page", "Page"), hint: ch.n, run: () => router.push(ch.href) })),
    ...c.projects.map((p) => ({ id: `p-${p.id}`, label: p.name, group: tr("Projet", "Project"), hint: p.code, run: () => router.push(`/dossier/projets/${p.id}`) })),
    { id: "copy", label: tr("Copier l'adresse email", "Copy email address"), group: "Contact", hint: profile.email, run: () => copy(profile.email) },
    { id: "mail", label: tr("Écrire un email", "Send an email"), group: "Contact", run: () => (window.location.href = `mailto:${profile.email}`) },
    { id: "cv", label: tr("Ouvrir le CV à imprimer", "Open the printable CV"), group: tr("Documents", "Documents"), run: () => router.push("/cv") },
    { id: "gh", label: "GitHub", group: tr("Liens", "Links"), hint: profile.githubUser, run: () => window.open(profile.github, "_blank", "noopener") },
    { id: "li", label: "LinkedIn", group: tr("Liens", "Links"), run: () => window.open(profile.linkedin, "_blank", "noopener") },
    { id: "game", label: tr("Jouer à Opération YEO", "Play Operation YEO"), group: tr("Jeu", "Game"), run: () => router.push("/") },
  ];

  return (
    <div className="rx">
      <a href="#contenu" className="skip">
        {tr("Aller au contenu", "Skip to content")}
      </a>
      <header className="rx-top">
        <div className="rx-top-in">
          <Link href="/dossier" className="brand" translate="no">
            <span className="brand-mark" aria-hidden />
            <span>
              yeo<span className="dim">-srv</span>
            </span>
          </Link>
          <span className="rx-crumb hide-sm">
            / dossier <span className="accent">{tr("déclassifié", "declassified")}</span>
          </span>
          <nav className="rx-nav" aria-label={tr("Pages du dossier", "File pages")}>
            {chapters.map((ch) => (
              <Link key={ch.href} href={ch.href} aria-current={isActive(path, ch.href) ? "page" : undefined}>
                {ch.label}
              </Link>
            ))}
          </nav>
          <div className="rx-tools">
            <button type="button" className="rx-k hide-sm" onClick={() => setPalette(true)} aria-label={tr("Ouvrir la palette de commandes", "Open the command palette")}>
              <Icon name="search" size={14} />
              <kbd>Ctrl K</kbd>
            </button>
            <LangToggle />
            <MissionChip />
          </div>
        </div>
        <div className="rx-progress" style={{ transform: `scaleX(${progress})` }} aria-hidden />
      </header>

      <nav className="rx-tabs" aria-label={tr("Pages du dossier", "File pages")}>
        {chapters.map((ch) => (
          <Link key={ch.href} href={ch.href} aria-current={isActive(path, ch.href) ? "page" : undefined}>
            <span className="mono">{ch.n}</span>
            {ch.label}
          </Link>
        ))}
      </nav>

      <main id="contenu">{children}</main>

      <footer className="rx-foot rx-wrap">
        <span className="dim">
          © {new Date().getFullYear()} {profile.name}
        </span>
        <Link href="/" className="rx-foot-game">
          <span className="mono accent">$</span> {tr("Envie d'essayer ? Cinq drapeaux vous attendent", "Feel like trying? Five flags are waiting")}
          <Icon name="arrow" size={14} />
        </Link>
      </footer>

      <Palette open={palette} onClose={() => setPalette(false)} actions={actions} />
    </div>
  );
}

/** Navigation de chapitre en bas de page : précédent et suivant. */
export function ChapterNav() {
  const { tr } = useI18n();
  const path = usePathname();
  const chapters = useChapters();
  const i = chapters.findIndex((ch) => isActive(path, ch.href));
  const prev = chapters[i - 1];
  const next = chapters[i + 1];
  return (
    <nav className="rx-chapters rx-wrap" aria-label={tr("Chapitres", "Chapters")}>
      {prev ? (
        <Link href={prev.href} className="rx-chap prev spot">
          <small>
            ← {tr("Précédent", "Previous")} · {prev.n}
          </small>
          <b>{prev.label}</b>
        </Link>
      ) : (
        <span />
      )}
      {next ? (
        <Link href={next.href} className="rx-chap next spot">
          <small>
            {tr("Suivant", "Next")} · {next.n} →
          </small>
          <b>{next.label}</b>
        </Link>
      ) : (
        <Link href="/" className="rx-chap next spot game">
          <small>{tr("Et maintenant ?", "What now?")} →</small>
          <b>{tr("Jouer à Opération YEO", "Play Operation YEO")}</b>
        </Link>
      )}
    </nav>
  );
}
