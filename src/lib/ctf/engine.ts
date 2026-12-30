import { profile, type Lang } from "@/lib/data";
import {
  BONUS_FILE,
  BONUS_FLAG,
  FLAGS,
  MISSION_ORDER,
  PASSWORD,
  SECTION_ALIASES,
  SECTION_OF,
  SECTION_ORDER,
  getMissions,
  missionScore,
  sectionLabel,
  type MissionId,
  type SectionId,
} from "./missions";
import { HOME, HOST, HOST_IP, NOTES_DIR, PROJECTS_DIR, displayPath, fromBase64, getFs, lookup, resolvePath, shift, toBase64, type FsNode } from "./fs";

export type Tone = "dir" | "accent" | "warn" | "err" | "dim" | "info" | "flag" | "add" | "del" | "strong";
export type Part = { text: string; tone?: Tone; href?: string };
export type Line = { parts: Part[]; kind?: "input" | "flag" | "gap"; prompt?: string };

export type User = "guest" | "yeo";

export type GameState = {
  cwd: string;
  user: User;
  captured: MissionId[];
  hints: Partial<Record<MissionId, number>>;
  startedAt: number | null;
  finishedAt: number | null;
  /** Drapeau bonus trouvé (hors des cinq missions). */
  bonus: boolean;
};

export const initialState = (): GameState => ({ cwd: HOME, user: "guest", captured: [], hints: {}, startedAt: null, finishedAt: null, bonus: false });

export type Effect =
  | { type: "clear" }
  | { type: "open"; section: SectionId }
  | { type: "recruiter" }
  | { type: "lang"; lang: Lang }
  | { type: "reset" }
  | { type: "captured"; mission: MissionId }
  | { type: "victory" }
  | { type: "bonus" };

export type Result = { lines: Line[]; state: GameState; effects: Effect[] };

export const COMMANDS = [
  "help", "ls", "cd", "cat", "pwd", "whoami", "clear", "base64", "rot13", "caesar", "git", "login", "logout",
  "nmap", "nc", "mission", "hint", "open", "submit", "score", "lang", "recruiter", "reset", "echo", "id", "uname", "hostname", "date",
] as const;

export const prompt = (s: GameState) => `${s.user}@${HOST}:${displayPath(s.cwd)}$`;

export const activeMission = (s: GameState): MissionId | null => MISSION_ORDER.find((m) => !s.captured.includes(m)) ?? null;

export const totalScore = (s: GameState) => s.captured.reduce((sum, m) => sum + missionScore(s.hints[m] ?? 0), 0);

export const hintsUsed = (s: GameState) => Object.values(s.hints).reduce((a, b) => a + (b ?? 0), 0);

/* ── Petits constructeurs de lignes ───────────────────────── */
const ln = (text: string, tone?: Tone): Line => ({ parts: [{ text, tone }] });
const parts = (...p: Part[]): Line => ({ parts: p });
const gap = (): Line => ({ parts: [], kind: "gap" });
const block = (text: string, tone?: Tone) => text.split("\n").map((t) => ln(t, tone));

/** Découpe une commande en mots, en respectant les guillemets. */
export function tokenize(raw: string): string[] {
  const out: string[] = [];
  const re = /"([^"]*)"|'([^']*)'|(\S+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(raw))) out.push(m[1] ?? m[2] ?? m[3]);
  return out;
}

type Stdin = { text: string; reveal?: MissionId };

type Ctx = {
  lang: Lang;
  t: (fr: string, en: string) => string;
  state: GameState;
  lines: Line[];
  effects: Effect[];
};

function capture(ctx: Ctx, mission: MissionId) {
  const { t, state, lang } = ctx;
  if (state.captured.includes(mission)) {
    ctx.lines.push(ln(t("Ce drapeau est déjà capturé.", "This flag is already captured."), "dim"));
    return;
  }
  state.captured = [...state.captured, mission];
  const section = SECTION_OF[mission];
  const missions = getMissions(lang);
  const m = missions.find((x) => x.id === mission)!;
  ctx.lines.push({
    kind: "flag",
    parts: [
      { text: t("DRAPEAU CAPTURÉ", "FLAG CAPTURED"), tone: "flag" },
      { text: `  ${m.n} · ${m.title}  ` },
      { text: FLAGS[mission], tone: "accent" },
    ],
  });
  ctx.lines.push(
    parts(
      { text: t(`Section « ${sectionLabel(section, lang)} » déverrouillée. `, `Section “${sectionLabel(section, lang)}” unlocked. `) },
      { text: `open ${section}`, tone: "info" },
      { text: t(" pour la lire.", " to read it.") }
    )
  );
  ctx.lines.push(ln(m.lesson, "dim"));
  ctx.effects.push({ type: "captured", mission });

  const next = activeMission(state);
  if (!next) {
    state.finishedAt = Date.now();
    ctx.lines.push(gap(), ln(t("Les cinq drapeaux sont capturés. Accès complet au dossier.", "All five flags captured. Full access to the file."), "accent"));
    ctx.effects.push({ type: "victory" });
  } else {
    const n = missions.find((x) => x.id === next)!;
    ctx.lines.push(parts({ text: t("Mission suivante : ", "Next mission: "), tone: "dim" }, { text: `${n.n} · ${n.title}`, tone: "strong" }, { text: ` — ${n.objective}`, tone: "dim" }));
  }
}

function notFound(ctx: Ctx, cmd: string, path: string) {
  ctx.lines.push(ln(ctx.t(`${cmd}: ${path} : aucun fichier ou dossier de ce nom`, `${cmd}: ${path}: no such file or directory`), "err"));
}

function denied(ctx: Ctx, cmd: string, path: string) {
  ctx.lines.push(ln(ctx.t(`${cmd}: ${path} : permission refusée`, `${cmd}: ${path}: permission denied`), "err"));
  ctx.lines.push(
    ln(
      ctx.t("Ce dossier appartient à l'utilisateur yeo. Il vous faut son mot de passe : login <mot de passe>.", "This folder belongs to the user yeo. You need their password: login <password>."),
      "dim"
    )
  );
}

/** Lit un fichier pour une commande ; affiche l'erreur et renvoie null en cas d'échec. */
function readFile(ctx: Ctx, cmd: string, arg: string | undefined): Stdin | null {
  if (!arg) {
    ctx.lines.push(ln(ctx.t(`${cmd}: fichier manquant`, `${cmd}: missing file`), "err"));
    return null;
  }
  const path = resolvePath(ctx.state.cwd, arg);
  const { node, denied: no } = lookup(getFs(ctx.lang), path, ctx.state.user);
  if (no) {
    denied(ctx, cmd, arg);
    return null;
  }
  if (!node) {
    notFound(ctx, cmd, arg);
    return null;
  }
  if (node.type === "dir") {
    ctx.lines.push(ln(ctx.t(`${cmd}: ${arg} : est un dossier`, `${cmd}: ${arg}: is a directory`), "err"));
    return null;
  }
  return { text: node.content, reveal: node.reveal };
}

/* ── Commandes ────────────────────────────────────────────── */

function help(ctx: Ctx) {
  const { t } = ctx;
  const rows: [string, string][] = [
    ["mission", t("objectif en cours et progression", "current objective and progress")],
    ["hint", t("un indice pour la mission en cours", "a hint for the current mission")],
    ["ls [-a] [chemin]", t("lister les fichiers (-a : fichiers cachés)", "list files (-a: hidden files)")],
    ["cd <chemin>", t("changer de dossier", "change folder")],
    ["cat <fichier>", t("afficher un fichier", "print a file")],
    ["base64 -d <fichier>", t("décoder du Base64", "decode Base64")],
    ["rot13 <fichier>", t("inverser un décalage ROT13", "reverse a ROT13 shift")],
    ["git log | git show", t("lire l'historique d'un dépôt", "read a repository's history")],
    ["login <mot de passe>", t("se connecter en tant que yeo", "log in as yeo")],
    ["nmap", t("scanner les ports de la machine", "scan the machine's ports")],
    ["nc <port>", t("se connecter à un port", "connect to a port")],
    ["open <section>", t("lire une section déverrouillée", "read an unlocked section")],
    ["submit <drapeau>", t("valider un drapeau à la main", "submit a flag by hand")],
    ["pwd · whoami · clear", t("commandes usuelles", "usual commands")],
    ["lang fr|en", t("changer de langue", "switch language")],
    ["recruiter", t("passer au mode recruteur, sans jouer", "switch to recruiter mode, no game")],
  ];
  ctx.lines.push(ln(t("Commandes disponibles", "Available commands"), "strong"));
  for (const [c, d] of rows) ctx.lines.push(parts({ text: "  " + c.padEnd(22), tone: "info" }, { text: d, tone: "dim" }));
  ctx.lines.push(ln(t("Tab complète les commandes et les fichiers ; ↑ et ↓ rappellent l'historique.", "Tab completes commands and files; ↑ and ↓ recall history."), "dim"));
}

function captureBonus(ctx: Ctx) {
  const { t, state } = ctx;
  if (state.bonus) {
    ctx.lines.push(ln(t("Le drapeau bonus est déjà à vous.", "The bonus flag is already yours."), "dim"));
    return;
  }
  state.bonus = true;
  ctx.lines.push({
    kind: "flag",
    parts: [{ text: t("DRAPEAU BONUS", "BONUS FLAG"), tone: "flag" }, { text: "  ", tone: undefined }, { text: BONUS_FLAG, tone: "accent" }],
  });
  ctx.lines.push(ln(t("Hors des cinq missions, pour les curieux. Il apparaîtra sur votre écran de fin.", "Outside the five missions, for the curious. It will show on your final screen."), "dim"));
  ctx.effects.push({ type: "bonus" });
}

function mission(ctx: Ctx) {
  const { t, state, lang } = ctx;
  const active = activeMission(state);
  ctx.lines.push(ln(t(`Progression : ${state.captured.length}/5 drapeaux`, `Progress: ${state.captured.length}/5 flags`), "strong"));
  for (const m of getMissions(lang)) {
    const done = state.captured.includes(m.id);
    const mark = done ? "[x]" : m.id === active ? "[>]" : "[ ]";
    ctx.lines.push(parts({ text: `  ${mark} ${m.n} · ${m.title.padEnd(16)}`, tone: done ? "accent" : m.id === active ? "warn" : "dim" }, { text: m.objective, tone: done ? "dim" : undefined }));
  }
  if (!active) ctx.lines.push(ln(t("Toutes les missions sont terminées. Bravo.", "Every mission is complete. Well done."), "accent"));
  else ctx.lines.push(ln(t("Bloqué ? Tapez hint (−50 points par indice).", "Stuck? Type hint (−50 points per hint)."), "dim"));
  ctx.lines.push(
    parts(
      { text: state.bonus ? "  [x] " : "  [?] ", tone: state.bonus ? "accent" : "dim" },
      { text: state.bonus ? t("Drapeau bonus trouvé.", "Bonus flag found.") : t("Un drapeau bonus est caché quelque part. Pour les curieux.", "A bonus flag is hidden somewhere. For the curious."), tone: "dim" }
    )
  );
}

function hint(ctx: Ctx) {
  const { t, state, lang } = ctx;
  const active = activeMission(state);
  if (!active) {
    ctx.lines.push(ln(t("Toutes les missions sont terminées : plus besoin d'indice.", "Every mission is complete: no hints needed."), "dim"));
    return;
  }
  const m = getMissions(lang).find((x) => x.id === active)!;
  const used = state.hints[active] ?? 0;
  const n = Math.min(used + 1, m.hints.length);
  if (n > used) state.hints = { ...state.hints, [active]: n };
  ctx.lines.push(
    parts(
      { text: t(`Indice ${n}/${m.hints.length}`, `Hint ${n}/${m.hints.length}`), tone: "warn" },
      { text: ` · ${m.n} ${m.title}`, tone: "dim" },
      { text: n > used ? t("  (−50 points)", "  (−50 points)") : "", tone: "dim" }
    ),
    ln(m.hints[n - 1])
  );
}

function ls(ctx: Ctx, args: string[]) {
  const { t, state, lang } = ctx;
  const flags = args.filter((a) => a.startsWith("-")).join("");
  const all = flags.includes("a");
  const long = flags.includes("l");
  const target = args.find((a) => !a.startsWith("-")) ?? ".";
  const path = resolvePath(state.cwd, target);
  const { node, denied: no } = lookup(getFs(lang), path, state.user);
  if (no) return denied(ctx, "ls", target);
  if (!node) return notFound(ctx, "ls", target);
  if (node.type === "file") {
    ctx.lines.push(ln(target));
    return;
  }
  let entries: [string, FsNode][] = Object.entries(node.children).sort(([a], [b]) => a.replace(/^\./, "").localeCompare(b.replace(/^\./, "")));
  if (!all) entries = entries.filter(([n]) => !n.startsWith("."));
  if (all && !long) entries = [[".", node], ["..", node], ...entries];
  if (!entries.length) {
    ctx.lines.push(ln(t("(dossier vide)", "(empty folder)"), "dim"));
    return;
  }
  if (long) {
    for (const [name, n] of entries) {
      const isDir = n.type === "dir";
      const perms = isDir ? (n.restricted ? "drwx------" : "drwxr-xr-x") : n.owner === "yeo" ? "-rw-r--r--" : "-rw-r-----";
      const size = isDir ? 4096 : new TextEncoder().encode(n.content).length;
      ctx.lines.push(parts({ text: `${perms}  ${n.owner.padEnd(6)} ${String(size).padStart(5)}  `, tone: "dim" }, { text: name + (isDir ? "/" : ""), tone: isDir ? "dir" : undefined }));
    }
    return;
  }
  const out: Part[] = [];
  entries.forEach(([name, n], i) => {
    const isDir = n.type === "dir" && name !== "." && name !== "..";
    out.push({ text: name + (isDir ? "/" : ""), tone: isDir || name === "." || name === ".." ? "dir" : name.startsWith(".") ? "warn" : undefined });
    if (i < entries.length - 1) out.push({ text: "   " });
  });
  ctx.lines.push({ parts: out });
}

function cd(ctx: Ctx, args: string[]) {
  const target = args[0] ?? "~";
  const path = resolvePath(ctx.state.cwd, target);
  const { node, denied: no } = lookup(getFs(ctx.lang), path, ctx.state.user);
  if (no) return denied(ctx, "cd", target);
  if (!node) return notFound(ctx, "cd", target);
  if (node.type !== "dir") {
    ctx.lines.push(ln(ctx.t(`cd: ${target} : n'est pas un dossier`, `cd: ${target}: not a directory`), "err"));
    return;
  }
  ctx.state.cwd = path;
}

function cat(ctx: Ctx, args: string[]) {
  const target = args.find((a) => !a.startsWith("-"));
  const f = readFile(ctx, "cat", target);
  if (!f) return;
  const path = resolvePath(ctx.state.cwd, target!);
  const tone: Tone | undefined = path.endsWith(".enc") || path.endsWith(".b64") ? "dim" : undefined;
  ctx.lines.push(...colorFlags(f.text, tone));
  // Les fichiers encodés ne livrent leur drapeau qu'une fois décodés.
  if (f.reveal === "recon") capture(ctx, "recon");
  if (path === BONUS_FILE) captureBonus(ctx);
  if (path.endsWith(".b64")) ctx.lines.push(ln(ctx.t("Ce texte est encodé en Base64. Il existe une commande pour le décoder.", "This text is Base64-encoded. There is a command to decode it."), "dim"));
  if (path.endsWith(".enc")) ctx.lines.push(ln(ctx.t("Texte illisible : les lettres semblent décalées. Essayez rot13.", "Unreadable text: the letters look shifted. Try rot13."), "dim"));
  if (path === `${NOTES_DIR}/config.env`)
    ctx.lines.push(ln(ctx.t("Le mot de passe n'est plus dans ce fichier… mais Git garde tout en mémoire.", "The password is no longer in this file… but Git remembers everything."), "dim"));
}

/** Met en valeur les drapeaux présents dans un texte. */
function colorFlags(text: string, tone?: Tone): Line[] {
  return text.split("\n").map((row) => {
    const i = row.indexOf("YEO{");
    if (i < 0) return ln(row, tone);
    return parts({ text: row.slice(0, i), tone }, { text: row.slice(i), tone: "accent" });
  });
}

function base64(ctx: Ctx, args: string[], stdin?: Stdin) {
  const decode = args.some((a) => a === "-d" || a === "--decode" || a === "-D");
  const target = args.find((a) => !a.startsWith("-") && a !== "<");
  const input = stdin ?? readFile(ctx, "base64", target);
  if (!input) return;
  if (!decode) {
    ctx.lines.push(...block(toBase64(input.text), "dim"));
    if (input.reveal === "decode") ctx.lines.push(ln(ctx.t("Ce fichier est déjà en Base64 : ajoutez -d pour le décoder.", "This file is already Base64: add -d to decode it."), "dim"));
    return;
  }
  const out = fromBase64(input.text);
  if (out === null) {
    ctx.lines.push(ln(ctx.t("base64: entrée invalide", "base64: invalid input"), "err"));
    return;
  }
  ctx.lines.push(...colorFlags(out));
  if (input.reveal === "decode") capture(ctx, "decode");
}

function rot(ctx: Ctx, cmd: string, n: number, target: string | undefined, stdin?: Stdin) {
  const input = stdin ?? readFile(ctx, cmd, target);
  if (!input) return;
  ctx.lines.push(...colorFlags(shift(input.text, -n)));
  if (input.reveal === "cipher" && ((n % 26) + 26) % 26 === 13) capture(ctx, "cipher");
}

const COMMITS = (t: Ctx["t"]) => [
  {
    hash: "3f9c2a1e",
    date: "Mon Dec 1 22:47 2025",
    msg: t("Retire le mot de passe de config.env", "Remove the password from config.env"),
    diff: ["--- a/config.env", "+++ b/config.env", ` PROJECTS_DIR=${PROJECTS_DIR}`, `-PROJECTS_PASSWORD=${PASSWORD}`, "+PROJECTS_PASSWORD=${PROJECTS_PASSWORD}"],
  },
  {
    hash: "a17be04c",
    date: "Mon Dec 1 22:31 2025",
    msg: t("Ajoute la configuration de /srv/projets", "Add the /srv/projets configuration"),
    diff: ["--- /dev/null", "+++ b/config.env", `+PROJECTS_DIR=${PROJECTS_DIR}`, `+PROJECTS_PASSWORD=${PASSWORD}`],
  },
  {
    hash: "0c1d5e92",
    date: "Sun Nov 30 19:05 2025",
    msg: t("Premières notes", "First notes"),
    diff: ["--- /dev/null", "+++ b/todo.md", "+# TODO"],
  },
];

function git(ctx: Ctx, args: string[]) {
  const { t, state } = ctx;
  if (!(state.cwd === NOTES_DIR || state.cwd.startsWith(NOTES_DIR + "/"))) {
    ctx.lines.push(ln(t("fatal: ce dossier n'est pas un dépôt git", "fatal: not a git repository"), "err"));
    ctx.lines.push(ln(t("Le seul dépôt de la machine se trouve dans ~/notes.", "The machine's only repository is in ~/notes."), "dim"));
    return;
  }
  const commits = COMMITS(t);
  const sub = args[0];
  if (sub === "log") {
    const oneline = args.includes("--oneline");
    commits.forEach((c, i) => {
      if (oneline) {
        ctx.lines.push(parts({ text: c.hash.slice(0, 7) + " ", tone: "warn" }, { text: c.msg }));
        return;
      }
      ctx.lines.push(parts({ text: `commit ${c.hash}`, tone: "warn" }, { text: i === 0 ? " (HEAD -> main)" : "", tone: "info" }));
      ctx.lines.push(ln(`Author: yeo <${profile.githubUser}@users.noreply.github.com>`, "dim"), ln(`Date:   ${c.date}`, "dim"), ln("    " + c.msg));
      if (i < commits.length - 1) ctx.lines.push(gap());
    });
    return;
  }
  if (sub === "show") {
    const ref = args[1];
    const c = !ref || ref === "HEAD" ? commits[0] : ref.length >= 4 ? commits.find((x) => x.hash.startsWith(ref)) : undefined;
    if (!c) {
      ctx.lines.push(ln(t(`fatal: commit introuvable : ${ref}`, `fatal: unknown commit: ${ref}`), "err"));
      return;
    }
    ctx.lines.push(ln(`commit ${c.hash}`, "warn"), ln(`Date:   ${c.date}`, "dim"), ln("    " + c.msg), gap());
    for (const d of c.diff) {
      const tone: Tone | undefined = d.startsWith("+++") || d.startsWith("---") ? "strong" : d.startsWith("+") ? "add" : d.startsWith("-") ? "del" : "dim";
      ctx.lines.push(ln(d, tone));
    }
    return;
  }
  if (sub === "status") {
    ctx.lines.push(ln(t("Sur la branche main. Rien à valider, l'arbre de travail est propre.", "On branch main. Nothing to commit, working tree clean.")));
    return;
  }
  ctx.lines.push(ln(t("Commandes git disponibles ici : git log, git show [commit], git status.", "Git commands available here: git log, git show [commit], git status."), "dim"));
}

function login(ctx: Ctx, args: string[]) {
  const { t, state } = ctx;
  if (state.user === "yeo") {
    ctx.lines.push(ln(t("Vous êtes déjà connecté en tant que yeo.", "You are already logged in as yeo."), "dim"));
    return;
  }
  const pw = args.filter((a) => a !== "yeo" && a !== "-u").pop();
  if (!pw) {
    ctx.lines.push(ln(t("usage : login <mot de passe>", "usage: login <password>"), "err"));
    return;
  }
  if (pw !== PASSWORD) {
    ctx.lines.push(ln(t("login: mot de passe incorrect", "login: incorrect password"), "err"));
    return;
  }
  state.user = "yeo";
  ctx.lines.push(ln(t("Authentification réussie. Bienvenue, yeo.", "Authentication succeeded. Welcome, yeo."), "accent"));
  ctx.lines.push(ln(t("Le dossier /srv/projets vous est maintenant ouvert.", "The /srv/projets folder is now open to you."), "dim"));
  capture(ctx, "secret");
}

function nmap(ctx: Ctx) {
  const { t } = ctx;
  ctx.lines.push(
    ln(`Starting Nmap scan on ${HOST} (${HOST_IP})`, "dim"),
    ln("PORT       STATE      SERVICE", "strong"),
    parts({ text: "22/tcp     filtered   ssh", tone: "dim" }),
    parts({ text: "80/tcp     open       http       " }, { text: t("ce portfolio · /var/www", "this portfolio · /var/www"), tone: "dim" }),
    parts({ text: "443/tcp    open       https      " }, { text: t("ce portfolio", "this portfolio"), tone: "dim" }),
    parts({ text: "1337/tcp   open       ", tone: "warn" }, { text: "unknown", tone: "warn" }),
    ln("Nmap done: 1 IP address (1 host up) scanned in 0.42 s", "dim"),
    ln(t("Un port non standard est ouvert. Qu'est-ce qui écoute derrière ?", "A non-standard port is open. What is listening behind it?"), "dim")
  );
}

function nc(ctx: Ctx, args: string[]) {
  const { t } = ctx;
  const port = [...args].reverse().find((a) => /^\d+$/.test(a));
  if (!port) {
    ctx.lines.push(ln(t("usage : nc <port>   (exemple : nc 80)", "usage: nc <port>   (example: nc 80)"), "err"));
    return;
  }
  if (port === "1337") {
    ctx.lines.push(
      ln(t(`Connexion établie avec ${HOST}:1337`, `Connected to ${HOST}:1337`), "dim"),
      gap(),
      ln("yeo-contact 1.0 — " + t("canal direct", "direct line"), "strong"),
      ln(t("Accès root accordé. Voici comment joindre Yomoyaha :", "Root access granted. Here is how to reach Yomoyaha:")),
      parts({ text: "  email     ", tone: "dim" }, { text: profile.email, tone: "info", href: `mailto:${profile.email}` }),
      parts({ text: "  linkedin  ", tone: "dim" }, { text: profile.linkedin, tone: "info", href: profile.linkedin }),
      parts({ text: "  github    ", tone: "dim" }, { text: profile.github, tone: "info", href: profile.github }),
      parts({ text: "  " }, { text: FLAGS.root, tone: "accent" }),
      gap()
    );
    capture(ctx, "root");
    return;
  }
  if (port === "80" || port === "443") {
    ctx.lines.push(ln("HTTP/1.1 200 OK", "accent"), ln(t("Vous y êtes déjà : ce port sert le portfolio que vous êtes en train de lire.", "You are already here: this port serves the portfolio you are reading."), "dim"), ln(t("Ses fichiers sont dans /var/www. Les sites web ont souvent un robots.txt…", "Its files live in /var/www. Websites often have a robots.txt…"), "dim"));
    return;
  }
  if (port === "22") {
    ctx.lines.push(ln(t("nc: connexion au port 22 : filtré par le pare-feu", "nc: port 22: filtered by the firewall"), "err"));
    return;
  }
  ctx.lines.push(ln(t(`nc: connexion au port ${port} : refusée`, `nc: port ${port}: connection refused`), "err"));
}

function open(ctx: Ctx, args: string[]) {
  const { t, state, lang } = ctx;
  const key = args[0]?.toLowerCase();
  const section = key ? SECTION_ALIASES[key] : undefined;
  if (!section) {
    if (key) ctx.lines.push(ln(t(`open: section inconnue : ${key}`, `open: unknown section: ${key}`), "err"));
    ctx.lines.push(ln(t("Sections du dossier :", "File sections:"), "strong"));
    for (const s of SECTION_ORDER) {
      const unlocked = state.captured.some((m) => SECTION_OF[m] === s);
      ctx.lines.push(parts({ text: `  ${s.padEnd(13)}`, tone: unlocked ? "info" : "dim" }, { text: unlocked ? t("déverrouillée", "unlocked") : t("verrouillée", "locked"), tone: unlocked ? "accent" : "dim" }));
    }
    return;
  }
  const mission = MISSION_ORDER.find((m) => SECTION_OF[m] === section)!;
  if (!state.captured.includes(mission)) {
    const m = getMissions(lang).find((x) => x.id === mission)!;
    ctx.lines.push(ln(t(`Section verrouillée. Capturez d'abord le drapeau de la mission ${m.n} · ${m.title}.`, `Section locked. First capture the flag of mission ${m.n} · ${m.title}.`), "warn"));
    return;
  }
  ctx.lines.push(ln(t(`Ouverture de la section « ${sectionLabel(section, lang)} »…`, `Opening section “${sectionLabel(section, lang)}”…`), "dim"));
  ctx.effects.push({ type: "open", section });
}

function submit(ctx: Ctx, args: string[]) {
  const flag = args.join(" ").trim();
  if (!flag) {
    ctx.lines.push(ln(ctx.t("usage : submit YEO{...}", "usage: submit YEO{...}"), "err"));
    return;
  }
  if (flag === BONUS_FLAG) return captureBonus(ctx);
  const mission = MISSION_ORDER.find((m) => FLAGS[m] === flag);
  if (!mission) {
    ctx.lines.push(ln(ctx.t("Drapeau invalide.", "Invalid flag."), "err"));
    return;
  }
  capture(ctx, mission);
}

/** Commandes dont la sortie peut alimenter un tube. */
function source(ctx: Ctx, argv: string[]): Stdin | null {
  const [cmd, ...args] = argv;
  if (cmd === "cat") return readFile(ctx, "cat", args.find((a) => !a.startsWith("-")));
  if (cmd === "echo") return { text: args.join(" ") };
  ctx.lines.push(ln(ctx.t("Seuls cat et echo peuvent alimenter un tube ici.", "Only cat and echo can feed a pipe here."), "err"));
  return null;
}

function exec(ctx: Ctx, argv: string[], stdin?: Stdin) {
  const { t, state } = ctx;
  const [rawCmd, ...args] = argv;
  const cmd = rawCmd.toLowerCase();
  switch (cmd) {
    case "help":
    case "aide":
    case "?":
      return help(ctx);
    case "mission":
    case "missions":
    case "status":
      return mission(ctx);
    case "hint":
    case "indice":
      return hint(ctx);
    case "ls":
    case "ll":
    case "dir":
      return ls(ctx, cmd === "ll" ? ["-la", ...args] : args);
    case "cd":
      return cd(ctx, args);
    case "cat":
    case "more":
    case "less":
    case "type":
      return stdin ? void ctx.lines.push(...colorFlags(stdin.text)) : cat(ctx, args);
    case "pwd":
      return void ctx.lines.push(ln(state.cwd));
    case "whoami":
      return void ctx.lines.push(ln(state.user));
    case "id":
      return void ctx.lines.push(ln(state.user === "yeo" ? "uid=1000(yeo) gid=1000(yeo)" : "uid=1001(guest) gid=1001(guest)"));
    case "hostname":
      return void ctx.lines.push(ln(HOST));
    case "uname":
      return void ctx.lines.push(ln(args.includes("-a") ? `Linux ${HOST} 6.11.0-yeo x86_64 GNU/Linux` : "Linux"));
    case "date":
      return void ctx.lines.push(ln(new Date().toLocaleString(ctx.lang === "fr" ? "fr-FR" : "en-GB")));
    case "echo":
      return void ctx.lines.push(ln(args.join(" ")));
    case "clear":
    case "cls":
      return void ctx.effects.push({ type: "clear" });
    case "base64":
      return base64(ctx, args, stdin);
    case "decode":
      return base64(ctx, ["-d", ...args], stdin);
    case "rot13":
      return rot(ctx, "rot13", 13, args[0], stdin);
    case "caesar": {
      const n = Number(args[0]);
      if (!Number.isInteger(n)) return void ctx.lines.push(ln(t("usage : caesar <décalage> <fichier>", "usage: caesar <shift> <file>"), "err"));
      return rot(ctx, "caesar", n, args[1], stdin);
    }
    case "git":
      return git(ctx, args);
    case "login":
      return login(ctx, args);
    case "su":
      return args.length > 1 ? login(ctx, args) : void ctx.lines.push(ln(t("Mot de passe requis : utilisez login <mot de passe>.", "Password required: use login <password>."), "warn"));
    case "logout":
      if (state.user === "guest") return void ctx.lines.push(ln(t("Vous êtes déjà invité.", "You are already a guest."), "dim"));
      state.user = "guest";
      if (state.cwd.startsWith(PROJECTS_DIR)) state.cwd = HOME;
      return void ctx.lines.push(ln(t("Déconnecté. Vous êtes de nouveau invité.", "Logged out. You are a guest again."), "dim"));
    case "nmap":
    case "scan":
      return nmap(ctx);
    case "nc":
    case "netcat":
    case "ncat":
    case "telnet":
    case "connect":
      return nc(ctx, args);
    case "ssh":
      return void ctx.lines.push(
        ln(t("ssh: port 22 filtré par le pare-feu.", "ssh: port 22 is filtered by the firewall."), "err"),
        ln(t("Une autre porte est peut-être ouverte : essayez nmap.", "Another door might be open: try nmap."), "dim")
      );
    case "open":
    case "ouvrir":
      return open(ctx, args);
    case "submit":
    case "flag":
      return submit(ctx, args);
    case "score": {
      const s = totalScore(state);
      return void ctx.lines.push(ln(t(`Score : ${s} points · ${state.captured.length}/5 drapeaux · ${hintsUsed(state)} indice(s)`, `Score: ${s} points · ${state.captured.length}/5 flags · ${hintsUsed(state)} hint(s)`) + (state.bonus ? t(" · bonus trouvé", " · bonus found") : "")));
    }
    case "lang": {
      const l = args[0];
      if (l === "fr" || l === "en") return void ctx.effects.push({ type: "lang", lang: l });
      return void ctx.lines.push(ln("usage : lang fr|en", "err"));
    }
    case "recruiter":
    case "recruteur":
    case "skip":
      ctx.lines.push(ln(t("Passage au mode recruteur…", "Switching to recruiter mode…"), "dim"));
      return void ctx.effects.push({ type: "recruiter" });
    case "reset":
      if (args.includes("--yes") || args.includes("-y")) return void ctx.effects.push({ type: "reset" });
      return void ctx.lines.push(ln(t("Cela efface votre progression. Tapez reset --yes pour confirmer.", "This erases your progress. Type reset --yes to confirm."), "warn"));
    case "sudo":
      return void ctx.lines.push(ln(t("guest n'apparaît pas dans le fichier sudoers. Cet incident sera signalé.", "guest is not in the sudoers file. This incident will be reported."), "err"));
    case "rm":
    case "mv":
    case "chmod":
    case "touch":
    case "mkdir":
    case "nano":
    case "vim":
    case "vi":
      return void ctx.lines.push(ln(t(`${cmd}: système de fichiers en lecture seule`, `${cmd}: read-only file system`), "err"));
    case "exit":
    case "quit":
      return void ctx.lines.push(ln(t("Pas de sortie par ici. Pour tout voir sans jouer, tapez recruiter.", "No way out here. To see everything without playing, type recruiter."), "dim"));
    case "man":
      return void ctx.lines.push(ln(t("Pas de manuel sur cette machine : tapez help.", "No manual on this machine: type help."), "dim"));
    default:
      if (/^YEO\{.*\}$/.test(rawCmd)) return submit(ctx, [rawCmd]);
      ctx.lines.push(ln(t(`${rawCmd} : commande introuvable. Tapez help.`, `${rawCmd}: command not found. Type help.`), "err"));
  }
}

/** Exécute une ligne de commande et renvoie les lignes affichées, le nouvel état et les effets. */
export function run(raw: string, current: GameState, lang: Lang): Result {
  const state: GameState = { ...current, captured: [...current.captured], hints: { ...current.hints } };
  if (state.startedAt === null) state.startedAt = Date.now();
  const ctx: Ctx = { lang, t: (fr, en) => (lang === "fr" ? fr : en), state, lines: [], effects: [] };
  const trimmed = raw.trim();
  if (!trimmed) return { lines: [], state, effects: [] };

  // Plusieurs commandes peuvent s'enchaîner avec && ou ;
  for (const command of trimmed.split(/\s*(?:&&|;)\s*/).filter(Boolean)) {
    if (ctx.effects.some((e) => e.type === "reset" || e.type === "recruiter")) break;
    const segments = command.split("|").map((s) => tokenize(s));
    if (segments.some((s) => !s.length)) {
      ctx.lines.push(ln(ctx.t("Erreur de syntaxe près de « | ».", "Syntax error near “|”."), "err"));
    } else if (segments.length === 1) {
      exec(ctx, segments[0]);
    } else if (segments.length === 2) {
      const input = source(ctx, segments[0]);
      if (input) exec(ctx, segments[1], input);
    } else {
      ctx.lines.push(ln(ctx.t("Un seul tube à la fois, s'il vous plaît.", "One pipe at a time, please."), "err"));
    }
  }
  return { lines: ctx.lines, state, effects: ctx.effects };
}

/** Complétion par Tab : commandes en premier mot, chemins ensuite. */
export function complete(input: string, state: GameState, lang: Lang): { value: string; options: string[] } {
  const endsWithSpace = /\s$/.test(input);
  const words = input.split(/\s+/).filter(Boolean);
  if (!words.length) return { value: input, options: [] };
  if (words.length === 1 && !endsWithSpace) {
    const opts = COMMANDS.filter((c) => c.startsWith(words[0].toLowerCase()));
    if (opts.length === 1) return { value: opts[0] + " ", options: [] };
    return { value: commonPrefix(opts, words[0]), options: opts.length > 1 ? [...opts] : [] };
  }
  const cmd = words[0].toLowerCase();
  const partial = endsWithSpace ? "" : words[words.length - 1];
  const head = input.slice(0, input.length - partial.length);

  if (cmd === "open" || cmd === "lang") {
    const pool = cmd === "open" ? [...SECTION_ORDER] : ["fr", "en"];
    const opts = pool.filter((s) => s.startsWith(partial.toLowerCase()));
    if (opts.length === 1) return { value: head + opts[0], options: [] };
    return { value: head + commonPrefix(opts, partial), options: opts.length > 1 ? opts : [] };
  }

  const slash = partial.lastIndexOf("/");
  const dirPart = slash >= 0 ? partial.slice(0, slash + 1) : "";
  const namePart = slash >= 0 ? partial.slice(slash + 1) : partial;
  const { node } = lookup(getFs(lang), resolvePath(state.cwd, dirPart || "."), state.user);
  if (!node || node.type !== "dir") return { value: input, options: [] };
  const names = Object.entries(node.children)
    .filter(([n]) => n.startsWith(namePart) && (namePart.startsWith(".") || !n.startsWith(".")))
    .map(([n, child]) => n + (child.type === "dir" ? "/" : ""));
  if (names.length === 1) return { value: head + dirPart + names[0] + (names[0].endsWith("/") ? "" : " "), options: [] };
  return { value: head + dirPart + commonPrefix(names, namePart), options: names.length > 1 ? names : [] };
}

function commonPrefix(list: readonly string[], fallback: string): string {
  if (!list.length) return fallback;
  let p = list[0];
  for (const s of list) while (!s.startsWith(p)) p = p.slice(0, -1);
  return p.length >= fallback.length ? p : fallback;
}

/** Texte d'accueil affiché au lancement de la mission. */
export function welcome(lang: Lang, resumed: GameState | null): Line[] {
  const t = (fr: string, en: string) => (lang === "fr" ? fr : en);
  if (resumed && resumed.captured.length) {
    return [
      ln(t(`Session restaurée sur ${HOST}.`, `Session restored on ${HOST}.`), "dim"),
      parts({ text: t(`Drapeaux : ${resumed.captured.length}/5. Tapez `, `Flags: ${resumed.captured.length}/5. Type `) }, { text: "mission", tone: "info" }, { text: t(" pour la suite.", " to continue.") }),
      gap(),
    ];
  }
  const hour = new Date().toLocaleTimeString(lang === "fr" ? "fr-FR" : "en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Abidjan" });
  return [
    ln(`ssh guest@${HOST} (${HOST_IP})`, "dim"),
    ln(t("Connexion établie. Accès invité.", "Connection established. Guest access."), "dim"),
    ln(t(`Il est ${hour} à Abidjan. Le serveur, lui, ne dort jamais.`, `It is ${hour} in Abidjan. The server never sleeps.`), "dim"),
    gap(),
    ln(t(`Bienvenue sur ${HOST}, le serveur personnel de ${profile.name}.`, `Welcome to ${HOST}, ${profile.name}'s personal server.`), "strong"),
    ln(t("Cinq drapeaux sont cachés sur cette machine. Chacun déverrouille une partie de son dossier.", "Five flags are hidden on this machine. Each one unlocks part of their file.")),
    gap(),
    parts({ text: t("Commencez par ", "Start with ") }, { text: "ls", tone: "info" }, { text: t(" puis ", " then ") }, { text: "cat readme.txt", tone: "info" }, { text: t(". Tapez ", ". Type ") }, { text: "help", tone: "info" }, { text: t(" pour toutes les commandes, ", " for every command, ") }, { text: "hint", tone: "info" }, { text: t(" si vous bloquez.", " if you get stuck.") }),
    gap(),
  ];
}
