"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { profile, type Project } from "@/lib/data";
import { useI18n } from "@/lib/i18n";
import { LANG_COLORS, useRepos } from "@/lib/github";
import { getMissions, MISSION_OF, type SectionId } from "@/lib/ctf/missions";
import { useCaptured } from "@/lib/ctf/progress";
import { Scramble } from "@/components/ctf/Panels";
import Globe from "@/components/ctf/Globe";
import { useLabels } from "./Sections";
import { ChapterNav } from "./Shell";
import { AbidjanClock, CountUp, Icon, Reveal, useCopy } from "./ui";

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");
const ALIASES: Record<string, string[]> = { "intelligence artificielle": ["ia", "ai"], "artificial intelligence": ["ia", "ai"] };

/** Projets où une compétence apparaît (pile technique ou mots-clés). */
function useSkillUsage() {
  const { c } = useI18n();
  return useMemo(() => {
    const map = new Map<string, Project[]>();
    c.skills.forEach((g) =>
      g.items.forEach((s) => {
        const keys = [norm(s), ...(ALIASES[norm(s)] ?? [])];
        map.set(s, c.projects.filter((p) => [...p.stack, ...p.tags].some((t) => keys.includes(norm(t)))));
      })
    );
    return map;
  }, [c]);
}

/* ── En-tête de chapitre, relié à sa mission ───────────── */
function PageHead({ n, title, lead, section, children }: { n: string; title: string; lead?: string; section: SectionId; children?: ReactNode }) {
  const { tr, lang } = useI18n();
  const captured = useCaptured();
  const m = getMissions(lang).find((x) => x.id === MISSION_OF[section])!;
  const done = captured?.includes(m.id);
  return (
    <header className="rx-pagehead rx-wrap">
      <div className="rx-pagehead-bg" aria-hidden>
        {n}
      </div>
      <p className="rx-pagehead-n">
        <span className="rx-head-n">{n}</span>
        <span className="mono dim">/ 05</span>
      </p>
      <h1 translate="no">
        <Scramble text={title} play />
      </h1>
      {lead && <p className="rx-pagehead-lead">{lead}</p>}
      <Link href="/" className={`rx-flag${done ? " done" : ""}`}>
        <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden>
          <path d="M3 14V2.5M3 3h8l-1.5 3L11 9H3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
        {done
          ? tr(`Drapeau ${m.n} capturé dans le jeu · ${m.title}`, `Flag ${m.n} captured in the game · ${m.title}`)
          : tr(`Dans le jeu, ce chapitre se gagne à la mission ${m.n} · ${m.title}`, `In the game, this chapter is won at mission ${m.n} · ${m.title}`)}
        <Icon name="arrow" size={12} />
      </Link>
      {children}
    </header>
  );
}

/* ── Page 01 : profil et vue d'ensemble ────────────────── */
export function Overview() {
  const { c, tr } = useI18n();
  const [booted, setBooted] = useState(false);
  useEffect(() => setBooted(true), []);
  const last = profile.name.replace(profile.firstName, "").trim();
  const skillCount = c.skills.reduce((n, g) => n + g.items.length, 0);

  const chapters = [
    { href: "/dossier/projets", n: "02", t: tr("Projets", "Projects"), d: c.projects.map((p) => p.name).join(" · "), k: `${c.projects.length} ${tr("projets", "projects")}` },
    { href: "/dossier/parcours", n: "03", t: tr("Parcours", "Background"), d: tr("De l'ESATIC au Master Cybersécurité et IA", "From ESATIC to a Master's in Cybersecurity and AI"), k: `${c.events.length} ${tr("étapes", "milestones")}` },
    { href: "/dossier/competences", n: "04", t: tr("Compétences", "Skills"), d: "Next.js · NestJS · Django · Flutter · Kotlin", k: `${skillCount} ${tr("technologies", "technologies")}` },
    { href: "/dossier/contact", n: "05", t: "Contact", d: profile.email, k: c.availability },
  ];

  return (
    <>
      <section className="rx-hero">
        <div className="rx-grid-bg" aria-hidden />
        <div className="rx-wrap rx-hero-in">
          <div className="rx-hero-text">
            <p className="rx-stamp">
              <span className="dot ok pulse" aria-hidden />
              {c.availability} · {c.location}
            </p>
            <h1 className="rx-name" translate="no">
              <span className="sr-only">{profile.name}</span>
              <span aria-hidden>
                <Scramble text={profile.firstName} play={booted} />
                <br />
                <span className="rx-name-last">
                  <Scramble text={last} play={booted} />
                </span>
              </span>
            </h1>
            <p className="rx-headline">{c.headline}</p>
            <p className="rx-lead">{c.bio[0]}</p>
            <p className="rx-lead">{c.bio[1]}</p>
            <div className="rx-cta">
              <a className="btn primary large" href={`mailto:${profile.email}`}>
                <Icon name="mail" />
                {tr("Me contacter", "Get in touch")}
              </a>
              <Link className="btn large" href="/cv">
                <Icon name="file" />
                {tr("CV", "Résumé")}
              </Link>
              <a className="btn large icon-only" href={profile.github} target="_blank" rel="noreferrer" aria-label="GitHub">
                <Icon name="github" size={18} />
              </a>
              <a className="btn large icon-only" href={profile.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn">
                <Icon name="linkedin" size={18} />
              </a>
            </div>
          </div>

          <Reveal className="rx-id spot">
            <div className="rx-id-head">
              <span>{tr("Fiche d'identification", "Identification sheet")}</span>
              <span className="accent">{tr("déclassifiée", "declassified")}</span>
            </div>
            <div className="rx-photo">
              <Image src={profile.photo} alt={profile.name} width={340} height={340} priority />
              <span className="rx-scan" aria-hidden />
              <i className="c tl" aria-hidden />
              <i className="c tr" aria-hidden />
              <i className="c bl" aria-hidden />
              <i className="c br" aria-hidden />
            </div>
            <dl className="rx-id-rows">
              <div>
                <dt>{tr("Rôle", "Role")}</dt>
                <dd>{c.role}</dd>
              </div>
              <div>
                <dt>{tr("Formation", "Studies")}</dt>
                <dd>{c.status}</dd>
              </div>
              <div>
                <dt>{tr("Diplôme", "Degree")}</dt>
                <dd>{tr("Licence SIGL", "Bachelor's, SIGL")}</dd>
              </div>
              <div>
                <dt>{tr("Langues", "Languages")}</dt>
                <dd>{c.languages.map((l) => `${l.name} ${l.level.match(/\(([^)]+)\)/)?.[1] ?? ""}`).join(" · ")}</dd>
              </div>
              <div>
                <dt>{tr("Statut", "Status")}</dt>
                <dd className="accent">{tr("Recherche un stage", "Looking for an internship")}</dd>
              </div>
            </dl>
          </Reveal>
        </div>
        <div className="rx-wrap">
          <Stats />
        </div>
      </section>

      <section className="rx-section rx-wrap" aria-labelledby="chap-title">
        <div className="rx-head">
          <span className="rx-head-n">{tr("Sommaire", "Contents")}</span>
          <h2 id="chap-title">{tr("Le dossier en quatre chapitres", "The file in four chapters")}</h2>
          <span className="rx-head-line" aria-hidden />
        </div>
        <div className="rx-chapgrid">
          {chapters.map((ch, i) => (
            <Reveal key={ch.href} delay={i * 70}>
              <Link href={ch.href} className="rx-chapcard spot">
                <span className="rx-chapcard-n">{ch.n}</span>
                <span className="rx-chapcard-k mono">{ch.k}</span>
                <b>{ch.t}</b>
                <span className="rx-chapcard-d">{ch.d}</span>
                <span className="rx-chapcard-go">
                  {tr("Ouvrir", "Open")} <Icon name="arrow" size={14} />
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      <GameBanner />
      <div style={{ height: 40 }} />
      <ChapterNav />
    </>
  );
}

function Stats() {
  const { c, tr } = useI18n();
  const years = new Date().getFullYear() - profile.since;
  const techs = c.skills.filter((g) => !/spécialisation|focus/i.test(g.group)).reduce((n, g) => n + g.items.length, 0);
  const items = [
    { v: c.projects.length, l: tr("projets menés", "projects built"), s: tr("web, mobile, IoT", "web, mobile, IoT") },
    { v: years, l: tr("années d'études", "years of study"), s: "ESATIC, Abidjan" },
    { v: techs, l: tr("technologies", "technologies"), s: tr("langages, frameworks, outils", "languages, frameworks, tools") },
    { v: c.events.filter((e) => e.kind === "hackathon").length, l: "hackathon", s: "SMARTWATT, IUA" },
  ];
  return (
    <dl className="rx-stats">
      {items.map((it, i) => (
        <Reveal key={it.l} delay={i * 80}>
          <dt>{it.l}</dt>
          <dd>
            <CountUp value={it.v} />
          </dd>
          <small>{it.s}</small>
        </Reveal>
      ))}
    </dl>
  );
}

/** Rappel du jeu : globe, progression et invitation à jouer. */
function GameBanner() {
  const { tr } = useI18n();
  const captured = useCaptured();
  const n = captured?.length ?? 0;
  return (
    <section className="rx-section rx-wrap">
      <Reveal className="rx-game spot">
        <div className="rx-game-globe" aria-hidden>
          <Globe captured={n} label="yeo-srv" />
        </div>
        <div className="rx-game-text">
          <p className="eyebrow accent">{tr("Opération YEO · le jeu", "Operation YEO · the game")}</p>
          <h2>{n === 5 ? tr("Vous avez déjà pris le serveur.", "You already own the server.") : tr("Ce dossier se mérite aussi.", "This file can also be earned.")}</h2>
          <p>
            {n === 5
              ? tr("Les cinq drapeaux sont à vous. Vous pouvez rejouer pour battre votre temps.", "All five flags are yours. Play again to beat your time.")
              : tr(
                  "Le même contenu se débloque en piratant un faux serveur depuis un terminal : cinq drapeaux, des indices à chaque étape, cinq à dix minutes. Aucune compétence requise.",
                  "The same content unlocks by hacking a mock server from a terminal: five flags, hints at every step, five to ten minutes. No skills required."
                )}
          </p>
          <div className="rx-game-meter" aria-label={tr(`${n} drapeaux sur 5`, `${n} of 5 flags`)}>
            {[0, 1, 2, 3, 4].map((i) => (
              <i key={i} className={i < n ? "on" : undefined} />
            ))}
            <span className="mono">{n}/5</span>
          </div>
          <Link href="/" className="btn primary large">
            <Icon name="play" size={14} />
            {n === 5 ? tr("Rejouer", "Play again") : n ? tr("Reprendre la mission", "Resume the mission") : tr("Lancer la mission", "Start the mission")}
          </Link>
        </div>
      </Reveal>
    </section>
  );
}

/* ── Page 02 : projets ─────────────────────────────────── */
export function ProjectsIndex() {
  const { c, tr } = useI18n();
  const labels = useLabels();
  const [filter, setFilter] = useState<"all" | Project["kind"]>("all");
  const list = c.projects.filter((p) => filter === "all" || p.kind === filter);
  const filters: [typeof filter, string][] = [
    ["all", tr("Tous", "All")],
    ["mobile", "Mobile"],
    ["web", "Web"],
  ];
  return (
    <>
      <PageHead
        n="02"
        section="projets"
        title={tr("Projets", "Projects")}
        lead={tr(
          "Des applications web et mobiles, de la santé connectée à la gestion d'un supermarché. Chaque fiche détaille le besoin, ce que j'ai fait et la pile technique.",
          "Web and mobile apps, from connected health to supermarket management. Each sheet covers the need, what I did and the tech stack."
        )}
      >
        <div className="rx-seg" role="group" aria-label={tr("Filtrer les projets", "Filter projects")}>
          {filters.map(([k, l]) => (
            <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)}>
              {l}
              <span>{k === "all" ? c.projects.length : c.projects.filter((p) => p.kind === k).length}</span>
            </button>
          ))}
        </div>
      </PageHead>

      <div className="rx-wrap">
        <div className="rx-pgrid">
          {list.map((p, i) => (
            <Reveal key={p.id} delay={i * 60} className={i === 0 && filter === "all" ? "feature" : undefined}>
              <Link href={`/dossier/projets/${p.id}`} className="rx-pcard spot">
                <span className="rx-proj-water" aria-hidden translate="no">
                  {p.code}
                </span>
                <span className="rx-pcard-top">
                  <span className="mono accent" translate="no">
                    {p.code}
                  </span>
                  <span className={`tag tag-${p.status}`}>{labels.status(p.status)}</span>
                  <span className="mono dim push">{p.year}</span>
                </span>
                <b>{p.name}</b>
                <span className="rx-pcard-meta">
                  {p.context} · {p.role}
                </span>
                <span className="rx-pcard-sum">{p.summary}</span>
                <span className="rx-pcard-foot">
                  <span className="chips">
                    {p.stack.slice(0, 4).map((s) => (
                      <span key={s} className="chip">
                        {s}
                      </span>
                    ))}
                  </span>
                  <span className="rx-pcard-go">
                    {tr("Voir la fiche", "View sheet")} <Icon name="arrow" size={14} />
                  </span>
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
      <Repos />
      <ChapterNav />
    </>
  );
}

/* ── Fiche d'un projet ─────────────────────────────────── */
export function ProjectDetail({ id }: { id: string }) {
  const { c, tr } = useI18n();
  const labels = useLabels();
  const usage = useSkillUsage();
  const i = c.projects.findIndex((p) => p.id === id);
  const p = c.projects[i];
  const prev = c.projects[(i - 1 + c.projects.length) % c.projects.length];
  const next = c.projects[(i + 1) % c.projects.length];
  const event = c.events.find((e) => e.projectId === id);
  const skills = [...usage.entries()].filter(([, ps]) => ps.some((x) => x.id === id)).map(([s]) => s);

  return (
    <article className="rx-detail">
      <header className="rx-detail-head">
        <div className="rx-grid-bg" aria-hidden />
        <div className="rx-wrap">
          <nav className="rx-bread mono" aria-label={tr("Fil d'Ariane", "Breadcrumb")}>
            <Link href="/dossier/projets">{tr("Projets", "Projects")}</Link>
            <span aria-hidden>/</span>
            <span translate="no">{p.code}</span>
          </nav>
          <span className="rx-detail-water" aria-hidden translate="no">
            {p.code}
          </span>
          <div className="rx-pp-head">
            <span className={`tag tag-${p.status}`}>{labels.status(p.status)}</span>
            <span className="tag">{p.kind === "mobile" ? "Mobile" : "Web"}</span>
          </div>
          <h1 translate="no">
            <Scramble text={p.name} play />
          </h1>
          <p className="rx-detail-sum">{p.summary}</p>
          <dl className="rx-detail-meta">
            <div>
              <dt>{tr("Année", "Year")}</dt>
              <dd>{p.year}</dd>
            </div>
            <div>
              <dt>{tr("Contexte", "Context")}</dt>
              <dd>{p.context}</dd>
            </div>
            <div>
              <dt>{tr("Rôle", "Role")}</dt>
              <dd>{p.role}</dd>
            </div>
            <div>
              <dt>{tr("Code", "Code")}</dt>
              <dd>
                {p.repo ? (
                  <a className="link" href={p.repo} target="_blank" rel="noreferrer">
                    GitHub ↗
                  </a>
                ) : (
                  <span className="dim">{tr("Non public", "Not public")}</span>
                )}
              </dd>
            </div>
          </dl>
        </div>
      </header>

      <div className="rx-wrap rx-detail-body">
        <Reveal className="rx-block spot">
          <h2>
            <span className="mono accent">01</span> {tr("Le besoin", "The need")}
          </h2>
          <p className="rx-block-big">{p.problem}</p>
        </Reveal>
        <Reveal className="rx-block spot" delay={80}>
          <h2>
            <span className="mono accent">02</span> {tr("Ce que j'ai fait", "What I did")}
          </h2>
          <ol className="rx-steps">
            {p.work.map((w, k) => (
              <li key={w}>
                <span className="mono">{String(k + 1).padStart(2, "0")}</span>
                <p>{w}</p>
              </li>
            ))}
          </ol>
        </Reveal>
        <Reveal className="rx-block spot" delay={120}>
          <h2>
            <span className="mono accent">03</span> {tr("Pile technique", "Tech stack")}
          </h2>
          <div className="chips big">
            {p.stack.map((s) => (
              <span key={s} className="chip">
                {s}
              </span>
            ))}
          </div>
          {skills.length > 0 && (
            <p className="rx-block-note">
              {tr("Compétences mobilisées : ", "Skills used: ")}
              {skills.map((s, k) => (
                <span key={s}>
                  <Link className="link" href={`/dossier/competences?s=${encodeURIComponent(s)}`}>
                    {s}
                  </Link>
                  {k < skills.length - 1 ? ", " : ""}
                </span>
              ))}
            </p>
          )}
        </Reveal>
        {event && (
          <Reveal className="rx-block spot" delay={160}>
            <h2>
              <span className="mono accent">04</span> {tr("Dans le parcours", "In the timeline")}
            </h2>
            <p>
              <span className="mono dim">{event.date}</span> · {event.detail}{" "}
              <Link className="link" href="/dossier/parcours">
                {tr("Voir le parcours", "See the timeline")} →
              </Link>
            </p>
          </Reveal>
        )}
      </div>

      <nav className="rx-chapters rx-wrap" aria-label={tr("Autres projets", "Other projects")}>
        <Link href={`/dossier/projets/${prev.id}`} className="rx-chap prev spot">
          <small>
            ← {tr("Projet précédent", "Previous project")} · <span translate="no">{prev.code}</span>
          </small>
          <b>{prev.name}</b>
        </Link>
        <Link href={`/dossier/projets/${next.id}`} className="rx-chap next spot">
          <small>
            {tr("Projet suivant", "Next project")} · <span translate="no">{next.code}</span> →
          </small>
          <b>{next.name}</b>
        </Link>
      </nav>
    </article>
  );
}

/* ── GitHub en direct ──────────────────────────────────── */
function Repos() {
  const { tr, locale } = useI18n();
  const { data, failed } = useRepos();
  const repos = useMemo(() => (data ?? []).filter((r) => !r.fork), [data]);
  const langs = useMemo(() => {
    const counts = new Map<string, number>();
    repos.forEach((r) => r.language && counts.set(r.language, (counts.get(r.language) ?? 0) + 1));
    const total = [...counts.values()].reduce((a, b) => a + b, 0);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([name, n]) => ({ name, pct: total ? (n / total) * 100 : 0 }));
  }, [repos]);

  return (
    <section className="rx-section rx-wrap" aria-labelledby="gh-title">
      <Reveal className="rx-gh">
        <div className="rx-gh-head">
          <div>
            <p className="eyebrow">
              <span className="dot ok pulse" aria-hidden /> {tr("En direct de GitHub", "Live from GitHub")}
            </p>
            <h2 id="gh-title">{tr("Dépôts publics", "Public repositories")}</h2>
          </div>
          <a className="btn small" href={profile.github} target="_blank" rel="noreferrer">
            <Icon name="github" size={14} />
            {profile.githubUser}
          </a>
        </div>
        {failed && (
          <p className="dim">
            {tr("GitHub ne répond pas pour le moment. Les dépôts sont visibles sur ", "GitHub is not answering right now. Repositories are on ")}
            <a className="link" href={profile.github}>
              github.com/{profile.githubUser}
            </a>
            .
          </p>
        )}
        {!data && !failed && (
          <ul className="rx-repo-list" aria-busy="true">
            {[0, 1, 2].map((k) => (
              <li key={k} className="skeleton" />
            ))}
          </ul>
        )}
        {data && (
          <>
            {langs.length > 0 && (
              <div className="rx-langbar">
                <div className="bar" role="img" aria-label={langs.map((l) => `${l.name} ${Math.round(l.pct)} %`).join(", ")}>
                  {langs.map((l) => (
                    <span key={l.name} style={{ width: `${l.pct}%`, background: LANG_COLORS[l.name] ?? "var(--faint)" }} />
                  ))}
                </div>
                <ul>
                  {langs.map((l) => (
                    <li key={l.name}>
                      <span className="lang-dot" style={{ background: LANG_COLORS[l.name] ?? "var(--faint)" }} aria-hidden />
                      {l.name} <span className="dim">{Math.round(l.pct)} %</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <ul className="rx-repo-list">
              {repos.slice(0, 6).map((r) => (
                <li key={r.id}>
                  <a href={r.html_url} target="_blank" rel="noreferrer" className="spot">
                    <span className="rx-repo-name" translate="no">
                      {r.name}
                      <Icon name="ext" size={13} />
                    </span>
                    <span className="rx-repo-desc">{r.description ?? tr("Pas de description.", "No description.")}</span>
                    <span className="repo-meta">
                      {r.language && (
                        <>
                          <span className="lang-dot" style={{ background: LANG_COLORS[r.language] ?? "var(--muted)" }} aria-hidden />
                          {r.language}
                          <span aria-hidden>·</span>
                        </>
                      )}
                      {new Date(r.pushed_at).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" })}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </>
        )}
      </Reveal>
    </section>
  );
}

/* ── Page 03 : parcours ────────────────────────────────── */
export function TimelineView() {
  const { c, tr } = useI18n();
  const labels = useLabels();
  const years = useMemo(() => {
    const sorted = [...c.events].sort((a, b) => b.sort.localeCompare(a.sort));
    const map = new Map<string, typeof sorted>();
    sorted.forEach((e) => map.set(e.sort.slice(0, 4), [...(map.get(e.sort.slice(0, 4)) ?? []), e]));
    return [...map.entries()];
  }, [c.events]);

  return (
    <>
      <PageHead
        n="03"
        section="parcours"
        title={tr("Parcours", "Background")}
        lead={tr(
          "Du baccalauréat au Master Cybersécurité et IA, en passant par une Licence SIGL, des projets d'équipe et un hackathon.",
          "From the baccalauréat to a Master's in Cybersecurity and AI, through a Bachelor's (SIGL), team projects and a hackathon."
        )}
      />
      <div className="rx-wrap">
        <div className="rx-tl">
          {years.map(([year, events]) => (
            <div key={year} className="rx-tl-year">
              <div className="rx-tl-y">
                <span>{year}</span>
              </div>
              <ol>
                {events.map((e, k) => (
                  <Reveal as="li" key={e.sort + e.title} delay={k * 60} className={e.current ? "current" : undefined}>
                    <span className="rx-tl-dot" aria-hidden />
                    <div className="rx-tl-card">
                      <div className="rx-tl-tags">
                        <span className={`tag tag-${e.kind}`}>{labels.kind(e.kind)}</span>
                        {e.current && <span className="tag tag-live">{tr("En cours", "Now")}</span>}
                        <span className="mono dim push">{e.date}</span>
                      </div>
                      <b>{e.title}</b>
                      <p>{e.detail}</p>
                      {e.projectId && (
                        <Link className="rx-tl-link" href={`/dossier/projets/${e.projectId}`}>
                          {tr("Voir la fiche du projet", "View the project sheet")} <Icon name="arrow" size={12} />
                        </Link>
                      )}
                    </div>
                  </Reveal>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </div>
      <ChapterNav />
    </>
  );
}

/* ── Page 04 : compétences ─────────────────────────────── */
export function SkillsView() {
  const { c, tr } = useI18n();
  const usage = useSkillUsage();
  const [picked, setPicked] = useState<string | null>(null);
  useEffect(() => {
    const s = new URLSearchParams(window.location.search).get("s");
    if (s && usage.get(s)?.length) setPicked(s);
  }, [usage]);
  const extra = (s: string) => (["next.js", "react"].includes(norm(s)) ? 1 : 0);
  const used = picked ? usage.get(picked) ?? [] : [];
  const cefr = ["A1", "A2", "B1", "B2", "C1", "C2"];

  return (
    <>
      <PageHead
        n="04"
        section="competences"
        title={tr("Compétences", "Skills")}
        lead={tr(
          "Les compétences soulignées ont servi dans un projet de ce dossier : cliquez dessus pour voir lesquels.",
          "Underlined skills were used in a project in this file: click one to see which."
        )}
      />
      <div className="rx-wrap">
        <div className="rx-skills">
          {c.skills.map((g, gi) => (
            <Reveal key={g.group} delay={gi * 60} className="rx-skill-card spot">
              <h3>
                <span className="mono dim">{String(gi + 1).padStart(2, "0")}</span> {g.group}
              </h3>
              <div className="chips">
                {g.items.map((s) => {
                  const n = (usage.get(s)?.length ?? 0) + extra(s);
                  return n ? (
                    <button key={s} type="button" className="chip chip-btn" aria-pressed={picked === s} onClick={() => setPicked(picked === s ? null : s)}>
                      {s}
                      <span className="chip-n">{n}</span>
                    </button>
                  ) : (
                    <span key={s} className="chip">
                      {s}
                    </span>
                  );
                })}
              </div>
            </Reveal>
          ))}
          <Reveal className="rx-skill-card spot rx-langs" delay={c.skills.length * 60}>
            <h3>
              <span className="mono dim">{String(c.skills.length + 1).padStart(2, "0")}</span> {tr("Langues", "Languages")}
            </h3>
            {c.languages.map((l) => {
              const lvl = cefr.findIndex((x) => l.level.includes(x));
              return (
                <div key={l.name} className="rx-lang">
                  <div>
                    <b>{l.name}</b>
                    <span className="dim">{l.level}</span>
                  </div>
                  <div className="rx-cefr" role="img" aria-label={`${l.name} : ${cefr[lvl] ?? l.level}`}>
                    {cefr.map((x, k) => (
                      <i key={x} className={k <= lvl ? "on" : undefined} title={x} />
                    ))}
                  </div>
                </div>
              );
            })}
          </Reveal>
        </div>
        <div className={`rx-used${picked ? " show" : ""}`} aria-live="polite">
          {picked ? (
            <>
              <span className="mono accent">{picked}</span>
              <span className="dim">{tr("utilisé dans", "used in")}</span>
              {used.map((p) => (
                <Link key={p.id} href={`/dossier/projets/${p.id}`} className="chip chip-link">
                  {p.name} →
                </Link>
              ))}
              {extra(picked) > 0 && <span className="chip">{tr("ce portfolio", "this portfolio")}</span>}
              <button type="button" className="text-btn dim" onClick={() => setPicked(null)}>
                {tr("Effacer", "Clear")}
              </button>
            </>
          ) : (
            <span className="dim">{tr("Choisissez une compétence soulignée.", "Pick an underlined skill.")}</span>
          )}
        </div>
      </div>
      <ChapterNav />
    </>
  );
}

/* ── Page 05 : contact ─────────────────────────────────── */
export function ContactView() {
  const { c, tr, locale } = useI18n();
  const [copied, copy] = useCopy();
  return (
    <>
      <PageHead n="05" section="contact" title="Contact" />
      <div className="rx-wrap">
        <Reveal className="rx-contact spot">
          <div className="rx-contact-glow" aria-hidden />
          <h2 className="rx-contact-title">{tr("Un stage en cybersécurité, en IA ou en développement ?", "An internship in cybersecurity, AI or software?")}</h2>
          <p className="rx-contact-lead">
            {tr(
              `${c.availability}, à ${c.location.split(",")[0]}, sur site ou en hybride. Le plus simple est de m'écrire un email.`,
              `${c.availability}, in ${c.location.split(",")[0]}, on site or hybrid. The easiest way to reach me is by email.`
            )}
          </p>
          <div className="rx-mail">
            <a href={`mailto:${profile.email}`} className="rx-mail-addr" translate="no">
              {profile.email}
            </a>
            <button type="button" className="btn" onClick={() => copy(profile.email)} aria-live="polite">
              <Icon name={copied ? "check" : "copy"} />
              {copied ? tr("Copié", "Copied") : tr("Copier", "Copy")}
            </button>
          </div>
          <div className="rx-contact-grid">
            <a href={profile.linkedin} target="_blank" rel="noreferrer" className="rx-tile">
              <Icon name="linkedin" size={18} />
              <span>
                <b>LinkedIn</b>
                <small>{profile.linkedinLabel}</small>
              </span>
              <Icon name="ext" size={14} />
            </a>
            <a href={profile.github} target="_blank" rel="noreferrer" className="rx-tile">
              <Icon name="github" size={18} />
              <span>
                <b>GitHub</b>
                <small>github.com/{profile.githubUser}</small>
              </span>
              <Icon name="ext" size={14} />
            </a>
            <Link href="/cv" className="rx-tile">
              <Icon name="file" size={18} />
              <span>
                <b>{tr("CV", "Résumé")}</b>
                <small>{tr("Version imprimable, A4", "Printable, A4")}</small>
              </span>
              <Icon name="arrow" size={14} />
            </Link>
            <div className="rx-tile static">
              <Icon name="clock" size={18} />
              <span>
                <b>
                  <AbidjanClock locale={locale} /> <span className="dim">GMT</span>
                </b>
                <small>{tr("Heure à Abidjan", "Time in Abidjan")}</small>
              </span>
            </div>
          </div>
        </Reveal>
      </div>
      <ChapterNav />
    </>
  );
}
