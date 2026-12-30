import { getContent, profile, type Lang } from "@/lib/data";
import { BONUS_FLAG, FLAGS, PASSWORD, type MissionId } from "./missions";

export type FileNode = { type: "file"; content: string; owner: string; /** Lire ce fichier (ou le décoder) révèle un drapeau. */ reveal?: MissionId };
export type DirNode = { type: "dir"; children: Record<string, FsNode>; owner: string; /** Réservé à l'utilisateur yeo. */ restricted?: boolean };
export type FsNode = FileNode | DirNode;

export const HOME = "/home/guest";
export const PROJECTS_DIR = "/srv/projets";
export const NOTES_DIR = `${HOME}/notes`;
export const HOST = "yeo-srv";
export const HOST_IP = "10.0.0.7";

const file = (content: string, owner = "yeo", reveal?: MissionId): FileNode => ({ type: "file", content, owner, reveal });
const dir = (children: Record<string, FsNode>, owner = "root", restricted = false): DirNode => ({ type: "dir", children, owner, restricted });

/** Encode en Base64 un texte UTF-8, coupé en lignes de 64 caractères. */
export function toBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return (btoa(bin).match(/.{1,64}/g) ?? []).join("\n");
}

/** Décode du Base64 en texte UTF-8 ; renvoie null si l'entrée est invalide. */
export function fromBase64(input: string): string | null {
  try {
    const clean = input.replace(/\s+/g, "");
    if (!clean || !/^[A-Za-z0-9+/]+=*$/.test(clean)) return null;
    const bin = atob(clean);
    const bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

/** Décale les lettres latines non accentuées de n places. */
export function shift(text: string, n: number): string {
  const k = ((n % 26) + 26) % 26;
  return text.replace(/[a-z]/gi, (ch) => {
    const base = ch <= "Z" ? 65 : 97;
    return String.fromCharCode(((ch.charCodeAt(0) - base + k) % 26) + base);
  });
}

function build(lang: Lang): DirNode {
  const L = (fr: string, en: string) => (lang === "fr" ? fr : en);
  const c = getContent(lang);

  const readme = [
    L(`${HOST} — serveur personnel de ${profile.name}`, `${HOST} — ${profile.name}'s personal server`),
    "─".repeat(46),
    L("Bienvenue, invité.", "Welcome, guest."),
    L("Cinq drapeaux sont cachés sur cette machine.", "Five flags are hidden on this machine."),
    L("Chacun déverrouille une partie du dossier de Yomoyaha.", "Each one unlocks part of Yomoyaha's file."),
    "",
    L("Premier conseil : tout ne se montre pas du premier coup.", "First tip: not everything shows up at first glance."),
    L("Tapez mission pour l'objectif, hint si vous bloquez.", "Type mission for the objective, hint if you get stuck."),
  ].join("\n");

  const profil = [
    `# ${profile.name}`,
    "",
    `${L("Rôle", "Role")}           ${c.role}`,
    `${L("Formation", "Studies")}      ${c.status}`,
    `${L("Lieu", "Location")}           ${c.location}`,
    `${L("Disponibilité", "Availability")}  ${c.availability}`,
    "",
    c.bio[0],
    "",
    FLAGS.recon,
  ].join("\n");

  const timeline = [
    L("PARCOURS — transmission chiffrée ? Non, seulement encodée.", "BACKGROUND — encrypted transmission? No, merely encoded."),
    "",
    ...[...c.events].sort((a, b) => b.sort.localeCompare(a.sort)).map((e) => `${e.date.padEnd(10)} ${e.title}`),
    "",
    FLAGS.decode,
  ].join("\n");

  const skills = [
    L("COMPETENCES", "SKILLS"),
    "",
    ...c.skills.map((g) => `${g.group.padEnd(18)} ${g.items.join(", ")}`),
    "",
    ...c.languages.map((l) => `${l.name.padEnd(18)} ${l.level}`),
    "",
    FLAGS.cipher,
  ].join("\n");

  const projectFiles = Object.fromEntries(
    c.projects.map((p) => [
      `${p.id}.md`,
      file(
        [
          `# ${p.name} (${p.year})`,
          "",
          p.summary,
          "",
          `${L("Contexte", "Context")}  ${p.context}`,
          `${L("Rôle", "Role")}      ${p.role}`,
          `Stack     ${p.stack.join(", ")}`,
          ...(p.repo ? [`Code      ${p.repo}`] : []),
        ].join("\n")
      ),
    ])
  );

  const today = new Date();
  const stamp = today.toLocaleDateString("en-US", { month: "short", day: "2-digit" });
  const authLog = [
    `${stamp} 03:12:07 ${HOST} sshd[812]: Failed password for root from 10.0.0.66 port 51122`,
    `${stamp} 03:12:09 ${HOST} sshd[812]: Failed password for root from 10.0.0.66 port 51122`,
    `${stamp} 03:12:11 ${HOST} sshd[812]: Failed password for admin from 10.0.0.66 port 51124`,
    `${stamp} 03:12:12 ${HOST} sshd[812]: Connection closed by 10.0.0.66 [preauth]`,
    `${stamp} 08:41:55 ${HOST} sshd[990]: Accepted publickey for yeo from 10.0.0.2`,
  ].join("\n");

  const robots = [
    "User-agent: *",
    "Disallow: /coulisses/",
    L("# Rien d'intéressant là-dedans. Vraiment.", "# Nothing interesting in there. Really."),
  ].join("\n");

  const makingOf = [
    L("COULISSES — comment ce portfolio est construit", "BEHIND THE SCENES — how this portfolio is built"),
    "─".repeat(46),
    L("Vous avez lu robots.txt : c'est l'un des premiers réflexes d'un test", "You read robots.txt: one of the first reflexes in a"),
    L("d'intrusion web. Un fichier censé cacher un chemin le désigne en fait.", "web penetration test. A file meant to hide a path actually points to it."),
    "",
    L("- Le serveur que vous explorez n'existe pas : c'est un interpréteur de", "- The server you are exploring does not exist: it is a command"),
    L("  commandes en TypeScript, avec un système de fichiers virtuel.", "  interpreter in TypeScript, with a virtual file system."),
    L("- Le globe de l'écran titre est dessiné point par point sur un canvas 2D,", "- The title-screen globe is drawn dot by dot on a 2D canvas,"),
    L("  sans bibliothèque 3D.", "  with no 3D library."),
    L("- Les sons sont synthétisés avec Web Audio : aucun fichier audio.", "- Sounds are synthesized with Web Audio: no audio files."),
    L("- La photo pixelisée est recalculée à chaque drapeau, dans le navigateur.", "- The pixelated photo is recomputed in the browser at every flag."),
    L("- Tout le contenu vient d'un seul fichier bilingue ; le jeu et le mode", "- All content comes from a single bilingual file; the game and"),
    L("  recruteur s'en servent tous les deux.", "  recruiter mode both read from it."),
    "- Next.js, React, TypeScript. Code source : " + profile.repo,
    "",
    BONUS_FLAG,
  ].join("\n");

  return dir({
    home: dir({
      guest: dir(
        {
          "readme.txt": file(readme),
          ".profil": file(profil, "yeo", "recon"),
          notes: dir(
            {
              "todo.md": file(
                [
                  "# TODO",
                  L("- [x] Finir OxyNova (Flutter, capteurs IoT, modèle d'IA)", "- [x] Finish OxyNova (Flutter, IoT sensors, AI model)"),
                  L("- [x] Retirer le mot de passe de config.env", "- [x] Remove the password from config.env"),
                  L("- [ ] Trouver un stage en cybersécurité ou en IA", "- [ ] Find an internship in cybersecurity or AI"),
                  L("- [ ] Réviser pour les partiels du Master CSIA", "- [ ] Revise for the CSIA Master's exams"),
                ].join("\n")
              ),
              "config.env": file([`PROJECTS_DIR=${PROJECTS_DIR}`, "PROJECTS_PASSWORD=${PROJECTS_PASSWORD}"].join("\n")),
            },
            "yeo"
          ),
        },
        "guest"
      ),
      yeo: dir({}, "yeo", true),
    }),
    var: dir({
      www: dir({
        "robots.txt": file(robots, "root"),
        coulisses: dir({ "making-of.txt": file(makingOf, "root") }),
      }),
      log: dir({
        "auth.log": file(authLog, "root"),
        "transmission.b64": file(toBase64(timeline), "root", "decode"),
      }),
    }),
    srv: dir({
      projets: dir(
        {
          ...projectFiles,
          "competences.enc": file(shift(skills, 13), "yeo", "cipher"),
        },
        "yeo",
        true
      ),
    }),
    etc: dir({
      hostname: file(HOST, "root"),
      motd: file(L(`Bienvenue sur ${HOST}. Toute activité est journalisée.`, `Welcome to ${HOST}. All activity is logged.`), "root"),
      passwd: file(
        ["root:x:0:0:root:/root:/bin/bash", "yeo:x:1000:1000:Yomoyaha Yeo:/home/yeo:/bin/bash", `guest:x:1001:1001:${L("Invité", "Guest")}:${HOME}:/bin/bash`].join("\n"),
        "root"
      ),
    }),
  });
}

const cache: Partial<Record<Lang, DirNode>> = {};
export const getFs = (lang: Lang): DirNode => (cache[lang] ??= build(lang));

/** Chemin absolu normalisé à partir du dossier courant. */
export function resolvePath(cwd: string, input: string): string {
  let p = input.trim();
  if (p === "~" || p.startsWith("~/")) p = HOME + p.slice(1);
  const parts = (p.startsWith("/") ? p : `${cwd}/${p}`).split("/");
  const out: string[] = [];
  for (const part of parts) {
    if (!part || part === ".") continue;
    if (part === "..") out.pop();
    else out.push(part);
  }
  return "/" + out.join("/");
}

export type Lookup = { node: FsNode | null; denied: boolean };

/** Parcourt l'arborescence ; un dossier réservé bloque l'invité. */
export function lookup(root: DirNode, path: string, user: string): Lookup {
  let node: FsNode = root;
  for (const part of path.split("/").filter(Boolean)) {
    if (node.type !== "dir") return { node: null, denied: false };
    if (node.restricted && user !== "yeo") return { node: null, denied: true };
    const next: FsNode | undefined = node.children[part];
    if (!next) return { node: null, denied: false };
    node = next;
  }
  if (node.type === "dir" && node.restricted && user !== "yeo") return { node, denied: true };
  return { node, denied: false };
}

export const displayPath = (path: string) => (path === HOME ? "~" : path.startsWith(HOME + "/") ? "~" + path.slice(HOME.length) : path);

export { PASSWORD };
