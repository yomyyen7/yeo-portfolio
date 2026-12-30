"use client";

import Image from "next/image";
import Link from "next/link";
import { profile, type Event, type Project } from "@/lib/data";
import { useI18n } from "@/lib/i18n";
import { LANG_COLORS, useRepos } from "@/lib/github";

export function useLabels() {
  const { tr } = useI18n();
  return {
    status: (s: Project["status"]) =>
      ({ delivered: tr("Livré", "Delivered"), hackathon: "Hackathon", active: tr("En cours", "In progress") })[s],
    kind: (k: Event["kind"]) =>
      ({ education: tr("Formation", "Education"), project: tr("Projet", "Project"), hackathon: "Hackathon", milestone: tr("Diplôme", "Degree") })[k],
  };
}

export function ProfileSection({ large = false }: { large?: boolean }) {
  const { c, tr } = useI18n();
  return (
    <div className={`sec-profile${large ? " large" : ""}`}>
      <div className="profile-id">
        <Image src={profile.photo} alt={profile.name} width={large ? 112 : 84} height={large ? 112 : 84} className="avatar" priority={large} />
        <div>
          {large ? <h1>{profile.name}</h1> : <h3>{profile.name}</h3>}
          <p className="profile-role">{c.headline}</p>
          <p className="profile-avail">
            <span className="dot ok" aria-hidden /> {c.availability} · {c.location}
          </p>
        </div>
      </div>
      <div className="prose">
        {c.bio.map((p) => (
          <p key={p.slice(0, 24)}>{p}</p>
        ))}
      </div>
      <dl className="facts">
        <div>
          <dt>{tr("Formation", "Studies")}</dt>
          <dd>{c.status}</dd>
        </div>
        <div>
          <dt>{tr("Langues", "Languages")}</dt>
          <dd>{c.languages.map((l) => `${l.name} ${l.level}`).join(" · ")}</dd>
        </div>
      </dl>
    </div>
  );
}

export function TimelineSection() {
  const { c, tr } = useI18n();
  const labels = useLabels();
  const events = [...c.events].sort((a, b) => b.sort.localeCompare(a.sort));
  return (
    <ol className="timeline">
      {events.map((e) => (
        <li key={e.sort + e.title} className={e.current ? "current" : undefined}>
          <span className="tl-date">{e.date}</span>
          <span className="tl-dot" aria-hidden />
          <div>
            <span className={`tag tag-${e.kind}`}>{labels.kind(e.kind)}</span>
            {e.current && <span className="tag tag-live">{tr("En cours", "Now")}</span>}
            <b>{e.title}</b>
            <p>{e.detail}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function ProjectsSection() {
  const { c, tr } = useI18n();
  const labels = useLabels();
  return (
    <div className="projects">
      {c.projects.map((p) => (
        <article key={p.id} className="project">
          <header>
            <span className="mono dim">{p.code}</span>
            <span className={`tag tag-${p.status}`}>{labels.status(p.status)}</span>
            <span className="mono dim push">{p.year}</span>
          </header>
          <h3>{p.name}</h3>
          <p className="project-meta">
            {p.context} · {p.role}
          </p>
          <p>{p.summary}</p>
          <div className="project-detail">
            <h4>{tr("Besoin", "Need")}</h4>
            <p>{p.problem}</p>
            <h4>{tr("Réalisation", "What I did")}</h4>
            <ul>
              {p.work.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </div>
          <footer>
            <div className="chips">
              {p.stack.map((s) => (
                <span key={s} className="chip">
                  {s}
                </span>
              ))}
            </div>
            {p.repo && (
              <a className="link" href={p.repo} target="_blank" rel="noreferrer">
                {tr("Code source", "Source code")} ↗
              </a>
            )}
          </footer>
        </article>
      ))}
    </div>
  );
}

export function SkillsSection() {
  const { c, tr } = useI18n();
  return (
    <dl className="skills">
      {c.skills.map((g) => (
        <div key={g.group}>
          <dt>{g.group}</dt>
          <dd className="chips">
            {g.items.map((s) => (
              <span key={s} className="chip">
                {s}
              </span>
            ))}
          </dd>
        </div>
      ))}
      <div>
        <dt>{tr("Langues", "Languages")}</dt>
        <dd className="chips">
          {c.languages.map((l) => (
            <span key={l.name} className="chip">
              {l.name} · {l.level}
            </span>
          ))}
        </dd>
      </div>
    </dl>
  );
}

export function ContactSection() {
  const { c, tr } = useI18n();
  const rows = [
    { label: "Email", value: profile.email, href: `mailto:${profile.email}` },
    { label: "LinkedIn", value: profile.linkedinLabel, href: profile.linkedin },
    { label: "GitHub", value: `github.com/${profile.githubUser}`, href: profile.github },
  ];
  return (
    <div className="contact">
      <p className="prose">
        {tr(
          `${c.availability}, à ${c.location.split(",")[0]}, sur site ou en hybride. Le plus simple est de m'écrire un email.`,
          `${c.availability}, in ${c.location.split(",")[0]}, on site or hybrid. The easiest way to reach me is by email.`
        )}
      </p>
      <dl className="contact-rows">
        {rows.map((r) => (
          <div key={r.label}>
            <dt>{r.label}</dt>
            <dd>
              <a className="link" href={r.href} target={r.href.startsWith("mailto") ? undefined : "_blank"} rel="noreferrer">
                {r.value}
              </a>
            </dd>
          </div>
        ))}
      </dl>
      <div className="actions">
        <a className="btn primary" href={`mailto:${profile.email}`}>
          {tr("Écrire un email", "Send an email")}
        </a>
        <Link className="btn" href="/cv">
          {tr("CV à imprimer", "Printable CV")}
        </Link>
      </div>
    </div>
  );
}

export function ReposSection() {
  const { tr, locale } = useI18n();
  const { data, failed } = useRepos();
  const repos = (data ?? []).filter((r) => !r.fork).slice(0, 6);
  if (failed)
    return (
      <p className="dim">
        {tr("GitHub ne répond pas pour le moment. Les dépôts sont visibles sur ", "GitHub is not answering right now. Repositories are on ")}
        <a className="link" href={profile.github}>
          github.com/{profile.githubUser}
        </a>
        .
      </p>
    );
  if (!data) return <p className="dim">{tr("Chargement des dépôts…", "Loading repositories…")}</p>;
  return (
    <ul className="repos">
      {repos.map((r) => (
        <li key={r.id}>
          <a href={r.html_url} target="_blank" rel="noreferrer">
            <b>{r.name}</b>
            <span className="dim">{r.description ?? tr("Pas de description.", "No description.")}</span>
            <span className="repo-meta">
              {r.language && (
                <>
                  <span className="lang-dot" style={{ background: LANG_COLORS[r.language] ?? "var(--muted)" }} aria-hidden />
                  {r.language} ·{" "}
                </>
              )}
              {tr("mis à jour le ", "updated ")}
              {new Date(r.pushed_at).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" })}
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
