"use client";

import Link from "next/link";
import { profile } from "@/lib/data";
import { useI18n } from "@/lib/i18n";
import LangToggle from "@/components/LangToggle";
import { ContactSection, ProfileSection, ProjectsSection, ReposSection, SkillsSection, TimelineSection } from "./Sections";

export default function Dossier() {
  const { tr } = useI18n();
  const nav = [
    ["projets", tr("Projets", "Projects")],
    ["parcours", tr("Parcours", "Background")],
    ["competences", tr("Compétences", "Skills")],
    ["contact", "Contact"],
  ];
  return (
    <div className="dz">
      <a href="#contenu" className="skip">
        {tr("Aller au contenu", "Skip to content")}
      </a>
      <header className="dz-top">
        <div className="dz-top-in">
          <Link href="/" className="brand">
            <span className="brand-mark" aria-hidden />
            <span>
            yeo<span className="dim">-srv</span>
          </span>
          </Link>
          <nav className="dz-nav hide-sm" aria-label={tr("Sections", "Sections")}>
            {nav.map(([id, label]) => (
              <a key={id} href={`#${id}`}>
                {label}
              </a>
            ))}
          </nav>
          <div className="top-actions">
            <LangToggle />
            <Link href="/" className="btn small">
              {tr("Jouer la mission", "Play the mission")}
            </Link>
          </div>
        </div>
      </header>

      <main id="contenu" className="dz-main">
        <section id="profil" className="dz-hero">
          <p className="eyebrow">{tr("Mode recruteur · dossier complet", "Recruiter mode · full file")}</p>
          <ProfileSection large />
          <div className="actions">
            <a className="btn primary" href={`mailto:${profile.email}`}>
              {tr("Écrire un email", "Send an email")}
            </a>
            <Link className="btn" href="/cv">
              {tr("CV à imprimer", "Printable CV")}
            </Link>
            <a className="btn" href={profile.github} target="_blank" rel="noreferrer">
              GitHub ↗
            </a>
            <a className="btn" href={profile.linkedin} target="_blank" rel="noreferrer">
              LinkedIn ↗
            </a>
          </div>
        </section>

        <section id="projets" className="dz-section">
          <div className="dz-head">
            <span className="mono dim">01</span>
            <h2>{tr("Projets", "Projects")}</h2>
          </div>
          <ProjectsSection />
          <h3 className="dz-sub">{tr("Dépôts GitHub récents", "Recent GitHub repositories")}</h3>
          <ReposSection />
        </section>

        <section id="parcours" className="dz-section">
          <div className="dz-head">
            <span className="mono dim">02</span>
            <h2>{tr("Parcours", "Background")}</h2>
          </div>
          <TimelineSection />
        </section>

        <section id="competences" className="dz-section">
          <div className="dz-head">
            <span className="mono dim">03</span>
            <h2>{tr("Compétences", "Skills")}</h2>
          </div>
          <SkillsSection />
        </section>

        <section id="contact" className="dz-section">
          <div className="dz-head">
            <span className="mono dim">04</span>
            <h2>Contact</h2>
          </div>
          <ContactSection />
        </section>
      </main>

      <footer className="dz-foot">
        <span className="dim">
          © {new Date().getFullYear()} {profile.name}
        </span>
        <Link href="/" className="link">
          {tr("Envie d'essayer ? Cinq drapeaux vous attendent →", "Feel like trying? Five flags are waiting →")}
        </Link>
      </footer>
    </div>
  );
}
