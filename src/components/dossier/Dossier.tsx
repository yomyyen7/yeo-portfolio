"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState, type KeyboardEvent } from "react";
import { profile, type Project } from "@/lib/data";
import { useI18n } from "@/lib/i18n";
import { LANG_COLORS, useRepos } from "@/lib/github";
import LangToggle from "@/components/LangToggle";
import { Scramble } from "@/components/ctf/Panels";
import { useLabels } from "./Sections";
import Palette, { type Action } from "./Palette";
import { AbidjanClock, CountUp, Icon, Reveal, useCopy, useScrollSpy, useSpotlight } from "./ui";

const IDS = ["profil", "projets", "parcours", "competences", "contact"] as const;

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");
/** Équivalences entre le nom d'une compétence et les mots-clés des projets. */
const ALIASES: Record<string, string[]> = { "intelligence artificielle": ["ia", "ai"], "artificial intelligence": ["ia", "ai"] };

export default function Dossier() {
  const { c, tr, locale } = useI18n();
  const { active, progress } = useScrollSpy([...IDS]);
  const [palette, setPalette] = useState(false);
  const [copied, copy] = useCopy();
  const [booted, setBooted] = useState(false);
  useSpotlight();

  useEffect(() => {
    setBooted(true);
    const onKey = (e: globalThis.KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPalette((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const nav: [string, string][] = [
    ["profil", tr("Profil", "Profile")],
    ["projets", tr("Projets", "Projects")],
    ["parcours", tr("Parcours", "Background")],
    ["competences", tr("Compétences", "Skills")],
    ["contact", "Contact"],
  ];

  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  const open = (url: string) => window.open(url, "_blank", "noopener");

  const actions: Action[] = [
    ...nav.map(([id, label], i) => ({ id: `go-${id}`, label, group: tr("Aller à", "Go to"), hint: `0${i + 1}`, run: () => go(id) })),
    ...c.projects.map((p) => ({
      id: `p-${p.id}`,
      label: p.name,
      group: tr("Projet", "Project"),
      hint: p.code,
      run: () => {
        window.dispatchEvent(new CustomEvent("dz-project", { detail: p.id }));
        go("projets");
      },
    })),
    { id: "copy", label: tr("Copier l'adresse email", "Copy email address"), group: "Contact", hint: profile.email, run: () => copy(profile.email) },
    { id: "mail", label: tr("Écrire un email", "Send an email"), group: "Contact", run: () => (window.location.href = `mailto:${profile.email}`) },
    { id: "cv", label: tr("Ouvrir le CV à imprimer", "Open the printable CV"), group: tr("Documents", "Documents"), run: () => (window.location.href = "/cv") },
    { id: "gh", label: "GitHub", group: tr("Liens", "Links"), hint: profile.githubUser, run: () => open(profile.github) },
    { id: "li", label: "LinkedIn", group: tr("Liens", "Links"), run: () => open(profile.linkedin) },
    { id: "game", label: tr("Jouer à Opération YEO", "Play Operation YEO"), group: tr("Jeu", "Game"), run: () => (window.location.href = "/") },
  ];

  return (
    <div className="rx">
      <a href="#contenu" className="skip">
        {tr("Aller au contenu", "Skip to content")}
      </a>

      <header className="rx-top">
        <div className="rx-top-in">
          <Link href="/" className="brand" translate="no" aria-label={tr("Retour au jeu", "Back to the game")}>
            <span className="brand-mark" aria-hidden />
            <span>
              yeo<span className="dim">-srv</span>
            </span>
          </Link>
          <span className="rx-crumb hide-sm">
            / dossier <span className="accent">{tr("déclassifié", "declassified")}</span>
          </span>
          <nav className="rx-nav" aria-label="Sections">
            {nav.map(([id, label]) => (
              <a key={id} href={`#${id}`} aria-current={active === id ? "true" : undefined}>
                {label}
              </a>
            ))}
          </nav>
          <div className="rx-tools">
            <button type="button" className="rx-k hide-sm" onClick={() => setPalette(true)} aria-label={tr("Ouvrir la palette de commandes", "Open the command palette")}>
              <Icon name="search" size={14} />
              <span>{tr("Rechercher", "Search")}</span>
              <kbd>Ctrl K</kbd>
            </button>
            <LangToggle />
            <Link href="/" className="btn small">
              <Icon name="play" size={12} />
              <span className="hide-sm">{tr("Jouer", "Play")}</span>
            </Link>
          </div>
        </div>
        <div className="rx-progress" style={{ transform: `scaleX(${progress})` }} aria-hidden />
      </header>

      <main id="contenu">
        {/* ── Profil ─────────────────────────────────────── */}
        <section id="profil" className="rx-hero">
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
                    <Scramble text={profile.name.replace(profile.firstName, "").trim()} play={booted} />
                  </span>
                </span>
              </h1>
              <p className="rx-headline">{c.headline}</p>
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
                <span className="accent">YEO-{new Date().getFullYear()}</span>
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
                  <dd>{c.languages.map((l) => l.name).join(", ")}</dd>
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

        <Projects />
        <Repos />
        <Timeline />
        <Skills />

        {/* ── Contact ────────────────────────────────────── */}
        <section id="contact" className="rx-section">
          <div className="rx-wrap">
            <Reveal className="rx-contact spot">
              <div className="rx-contact-glow" aria-hidden />
              <SectionHead n="05" title="Contact" />
              <h2 className="rx-contact-title">
                {tr("Un stage en cybersécurité, en IA ou en développement ?", "An internship in cybersecurity, AI or software?")}
              </h2>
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
        </section>
      </main>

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

function SectionHead({ n, title, aside }: { n: string; title: string; aside?: React.ReactNode }) {
  return (
    <div className="rx-head">
      <span className="rx-head-n">{n}</span>
      <h2>{title}</h2>
      <span className="rx-head-line" aria-hidden />
      {aside}
    </div>
  );
}

/* ── Chiffres clés ─────────────────────────────────────── */
function Stats() {
  const { c, tr } = useI18n();
  const years = new Date().getFullYear() - profile.since;
  const techs = c.skills.filter((g) => g.items.length && !/spécialisation|focus/i.test(g.group)).reduce((n, g) => n + g.items.length, 0);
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

/* ── Projets : liste et fiche détaillée ────────────────── */
function Projects() {
  const { c, tr } = useI18n();
  const labels = useLabels();
  const [filter, setFilter] = useState<"all" | Project["kind"]>("all");
  const list = c.projects.filter((p) => filter === "all" || p.kind === filter);
  const [sel, setSel] = useState(c.projects[0].id);
  const current = list.find((p) => p.id === sel) ?? list[0];

  useEffect(() => {
    const onPick = (e: Event) => {
      setFilter("all");
      setSel((e as CustomEvent<string>).detail);
    };
    window.addEventListener("dz-project", onPick);
    return () => window.removeEventListener("dz-project", onPick);
  }, []);

  const onKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const next = e.key === "ArrowDown" || e.key === "ArrowRight" ? i + 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? i - 1 : null;
    if (next === null) return;
    e.preventDefault();
    const p = list[(next + list.length) % list.length];
    setSel(p.id);
    document.getElementById(`tab-${p.id}`)?.focus();
  };

  const filters: [typeof filter, string][] = [
    ["all", tr("Tous", "All")],
    ["mobile", "Mobile"],
    ["web", "Web"],
  ];

  return (
    <section id="projets" className="rx-section">
      <div className="rx-wrap">
        <SectionHead
          n="02"
          title={tr("Projets", "Projects")}
          aside={
            <div className="rx-seg" role="group" aria-label={tr("Filtrer les projets", "Filter projects")}>
              {filters.map(([k, l]) => (
                <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)}>
                  {l}
                  <span>{k === "all" ? c.projects.length : c.projects.filter((p) => p.kind === k).length}</span>
                </button>
              ))}
            </div>
          }
        />
        <Reveal className="rx-proj">
          <div className="rx-proj-list" role="tablist" aria-orientation="vertical" aria-label={tr("Projets", "Projects")}>
            {list.map((p, i) => (
              <button
                key={p.id}
                id={`tab-${p.id}`}
                type="button"
                role="tab"
                aria-selected={p.id === current.id}
                aria-controls="proj-panel"
                tabIndex={p.id === current.id ? 0 : -1}
                onClick={() => setSel(p.id)}
                onKeyDown={(e) => onKey(e, i)}
              >
                <span className="rx-pl-code" translate="no">{p.code}</span>
                <span className="rx-pl-name">{p.name}</span>
                <span className="rx-pl-meta">
                  <span className={`st st-${p.status}`} aria-hidden />
                  {p.year}
                </span>
              </button>
            ))}
          </div>

          <article id="proj-panel" role="tabpanel" aria-labelledby={`tab-${current.id}`} className="rx-proj-panel spot" key={current.id}>
            <span className="rx-proj-water" aria-hidden translate="no">
              {current.code}
            </span>
            <header className="rx-pp-head">
              <span className={`tag tag-${current.status}`}>{labels.status(current.status)}</span>
              <span className="tag">{current.kind === "mobile" ? "Mobile" : "Web"}</span>
              <span className="mono dim push">{current.year}</span>
            </header>
            <h3>{current.name}</h3>
            <p className="rx-pp-meta">
              {current.context} <span aria-hidden>·</span> {current.role}
            </p>
            <p className="rx-pp-sum">{current.summary}</p>
            <div className="rx-pp-cols">
              <div>
                <h4>{tr("Le besoin", "The need")}</h4>
                <p>{current.problem}</p>
              </div>
              <div>
                <h4>{tr("Ce que j'ai fait", "What I did")}</h4>
                <ul>
                  {current.work.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              </div>
            </div>
            <footer className="rx-pp-foot">
              <div className="chips">
                {current.stack.map((s) => (
                  <span key={s} className="chip">
                    {s}
                  </span>
                ))}
              </div>
              {current.repo ? (
                <a className="btn small" href={current.repo} target="_blank" rel="noreferrer">
                  <Icon name="github" size={14} />
                  {tr("Code source", "Source code")}
                </a>
              ) : (
                <span className="dim small-note">{tr("Code non public", "Code not public")}</span>
              )}
            </footer>
          </article>
        </Reveal>
      </div>
    </section>
  );
}

/* ── GitHub en direct ──────────────────────────────────── */
function Repos() {
  const { tr, locale } = useI18n();
  const { data, failed } = useRepos();
  const repos = (data ?? []).filter((r) => !r.fork);
  const langs = useMemo(() => {
    const counts = new Map<string, number>();
    repos.forEach((r) => r.language && counts.set(r.language, (counts.get(r.language) ?? 0) + 1));
    const total = [...counts.values()].reduce((a, b) => a + b, 0);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([name, n]) => ({ name, pct: total ? (n / total) * 100 : 0 }));
  }, [repos]);

  return (
    <section className="rx-section rx-repos-sec" aria-labelledby="gh-title">
      <div className="rx-wrap">
        <Reveal className="rx-gh">
          <div className="rx-gh-head">
            <div>
              <p className="eyebrow">
                <span className="dot ok pulse" aria-hidden /> {tr("En direct de GitHub", "Live from GitHub")}
              </p>
              <h3 id="gh-title">{tr("Dépôts publics", "Public repositories")}</h3>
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
              {[0, 1, 2].map((i) => (
                <li key={i} className="skeleton" />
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
      </div>
    </section>
  );
}

/* ── Parcours, groupé par année ────────────────────────── */
function Timeline() {
  const { c, tr } = useI18n();
  const labels = useLabels();
  const years = useMemo(() => {
    const sorted = [...c.events].sort((a, b) => b.sort.localeCompare(a.sort));
    const map = new Map<string, typeof sorted>();
    sorted.forEach((e) => {
      const y = e.sort.slice(0, 4);
      map.set(y, [...(map.get(y) ?? []), e]);
    });
    return [...map.entries()];
  }, [c.events]);
  const go = (id: string) => {
    window.dispatchEvent(new CustomEvent("dz-project", { detail: id }));
    document.getElementById("projets")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section id="parcours" className="rx-section">
      <div className="rx-wrap">
        <SectionHead n="03" title={tr("Parcours", "Background")} />
        <div className="rx-tl">
          {years.map(([year, events]) => (
            <div key={year} className="rx-tl-year">
              <div className="rx-tl-y">
                <span>{year}</span>
              </div>
              <ol>
                {events.map((e, i) => (
                  <Reveal as="li" key={e.sort + e.title} delay={i * 60} className={e.current ? "current" : undefined}>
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
                        <button type="button" className="rx-tl-link" onClick={() => go(e.projectId!)}>
                          {tr("Voir le projet", "See the project")} <Icon name="arrow" size={12} />
                        </button>
                      )}
                    </div>
                  </Reveal>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── Compétences reliées aux projets ───────────────────── */
function Skills() {
  const { c, tr } = useI18n();
  const [picked, setPicked] = useState<string | null>(null);

  const usage = useMemo(() => {
    const map = new Map<string, string[]>();
    const portfolio = tr("Ce portfolio", "This portfolio");
    c.skills.forEach((g) =>
      g.items.forEach((s) => {
        const keys = [norm(s), ...(ALIASES[norm(s)] ?? [])];
        const names = c.projects.filter((p) => [...p.stack, ...p.tags].some((t) => keys.includes(norm(t)))).map((p) => p.name);
        if (["next.js", "react"].includes(norm(s))) names.push(portfolio);
        map.set(s, names);
      })
    );
    return map;
  }, [c, tr]);

  const used = picked ? usage.get(picked) ?? [] : [];
  const cefr = ["A1", "A2", "B1", "B2", "C1", "C2"];

  return (
    <section id="competences" className="rx-section">
      <div className="rx-wrap">
        <SectionHead n="04" title={tr("Compétences", "Skills")} />
        <p className="rx-note">
          {tr("Les compétences soulignées ont servi dans un projet : cliquez pour voir lequel.", "Underlined skills were used in a project: click one to see where.")}
        </p>
        <div className="rx-skills">
          {c.skills.map((g, gi) => (
            <Reveal key={g.group} delay={gi * 60} className="rx-skill-card spot">
              <h3>
                <span className="mono dim">{String(gi + 1).padStart(2, "0")}</span> {g.group}
              </h3>
              <div className="chips">
                {g.items.map((s) => {
                  const n = usage.get(s)?.length ?? 0;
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
                    {cefr.map((x, i) => (
                      <i key={x} className={i <= lvl ? "on" : undefined} title={x} />
                    ))}
                  </div>
                </div>
              );
            })}
          </Reveal>
        </div>
        <div className={`rx-used${picked ? " show" : ""}`} aria-live="polite">
          {picked && (
            <>
              <span className="mono accent">{picked}</span>
              <span className="dim">{tr("utilisé dans", "used in")}</span>
              {used.map((n) => (
                <span key={n} className="chip">
                  {n}
                </span>
              ))}
              <button type="button" className="text-btn dim" onClick={() => setPicked(null)}>
                {tr("Effacer", "Clear")}
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
