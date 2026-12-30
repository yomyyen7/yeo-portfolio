import type { Lang } from "@/lib/data";

/** Les cinq missions, dans l'ordre conseillé. */
export const MISSION_ORDER = ["recon", "decode", "secret", "cipher", "root"] as const;
export type MissionId = (typeof MISSION_ORDER)[number];

/** Chaque mission déverrouille une section du dossier. */
export const SECTION_ORDER = ["profil", "parcours", "projets", "competences", "contact"] as const;
export type SectionId = (typeof SECTION_ORDER)[number];

export const SECTION_OF: Record<MissionId, SectionId> = {
  recon: "profil",
  decode: "parcours",
  secret: "projets",
  cipher: "competences",
  root: "contact",
};

export const MISSION_OF: Record<SectionId, MissionId> = {
  profil: "recon",
  parcours: "decode",
  projets: "secret",
  competences: "cipher",
  contact: "root",
};

export const FLAGS: Record<MissionId, string> = {
  recon: "YEO{h1dd3n_f1l3s_4r3_n0t_s3cr3t}",
  decode: "YEO{b4s364_1s_n0t_3ncrypt10n}",
  secret: "YEO{g1t_n3v3r_f0rg3ts}",
  cipher: "YEO{r0t13_1s_n0t_crypt0}",
  root: "YEO{r00t_4cc3ss_gr4nt3d}",
};

/** Drapeau bonus, hors des cinq missions : pour les curieux qui lisent robots.txt. */
export const BONUS_FLAG = "YEO{cur10s1ty_1s_4_sk1ll}";
export const BONUS_FILE = "/var/www/coulisses/making-of.txt";

/** Mot de passe oublié dans l'historique Git de ~/notes. */
export const PASSWORD = "oxynova2026";

export const POINTS_PER_FLAG = 200;
export const HINT_COST = 50;
export const MIN_POINTS_PER_FLAG = 50;
export const MAX_SCORE = POINTS_PER_FLAG * MISSION_ORDER.length;

export type Mission = {
  id: MissionId;
  /** Numéro affiché, 01 à 05. */
  n: string;
  title: string;
  objective: string;
  /** Notion de sécurité travaillée par la mission. */
  lesson: string;
  hints: string[];
  section: SectionId;
};

export function getMissions(lang: Lang): Mission[] {
  const L = (fr: string, en: string) => (lang === "fr" ? fr : en);
  const list: Omit<Mission, "n" | "section">[] = [
    {
      id: "recon",
      title: L("Reconnaissance", "Reconnaissance"),
      objective: L("Trouver le fichier caché de votre dossier personnel.", "Find the hidden file in your home folder."),
      lesson: L(
        "Un fichier caché n'est pas un fichier protégé : il suffit de savoir regarder.",
        "A hidden file is not a protected file: you only need to know how to look."
      ),
      hints: [
        L("Regardez autour de vous : la commande ls liste les fichiers du dossier.", "Look around: the ls command lists the files in the folder."),
        L(
          "Sous Linux, un fichier dont le nom commence par un point est caché. La commande ls -a l'affiche.",
          "On Linux, a file whose name starts with a dot is hidden. The ls -a command shows it."
        ),
        L("Tapez cat .profil", "Type cat .profil"),
      ],
    },
    {
      id: "decode",
      title: L("Décodage", "Decoding"),
      objective: L("Décoder la transmission interceptée dans les journaux du système.", "Decode the intercepted transmission in the system logs."),
      lesson: L(
        "Le Base64 est un encodage, pas un chiffrement : n'importe qui peut le lire.",
        "Base64 is an encoding, not encryption: anyone can read it."
      ),
      hints: [
        L("Les journaux du système sont rangés dans /var/log. Tapez cd /var/log puis ls.", "System logs live in /var/log. Type cd /var/log, then ls."),
        L(
          "Le fichier transmission.b64 est écrit en Base64. La commande base64 avec l'option -d le décode.",
          "The file transmission.b64 is written in Base64. The base64 command with the -d option decodes it."
        ),
        L("Tapez base64 -d /var/log/transmission.b64", "Type base64 -d /var/log/transmission.b64"),
      ],
    },
    {
      id: "secret",
      title: L("Secret oublié", "Leaked secret"),
      objective: L(
        "Retrouver le mot de passe oublié dans l'historique Git, puis vous connecter.",
        "Recover the password left in the Git history, then log in."
      ),
      lesson: L(
        "Supprimer un mot de passe du code ne l'efface pas de l'historique Git.",
        "Deleting a password from the code does not erase it from the Git history."
      ),
      hints: [
        L(
          "Le dossier /srv/projets demande un mot de passe. Les notes de ~/notes sont suivies par Git.",
          "The /srv/projets folder needs a password. The notes in ~/notes are tracked by Git."
        ),
        L(
          "Dans ~/notes, git log affiche l'historique et git show affiche le détail du dernier commit.",
          "In ~/notes, git log shows the history and git show shows the details of the latest commit."
        ),
        L(`Le mot de passe est ${PASSWORD}. Tapez login ${PASSWORD}`, `The password is ${PASSWORD}. Type login ${PASSWORD}`),
      ],
    },
    {
      id: "cipher",
      title: L("Chiffrement", "Cipher"),
      objective: L("Déchiffrer le fichier des compétences rangé dans /srv/projets.", "Decrypt the skills file stored in /srv/projets."),
      lesson: L(
        "Un chiffrement par décalage se casse en quelques secondes : il ne protège rien.",
        "A shift cipher breaks in seconds: it protects nothing."
      ),
      hints: [
        L(
          "Connectez-vous d'abord (mission 03), puis lisez /srv/projets/competences.enc avec cat.",
          "Log in first (mission 03), then read /srv/projets/competences.enc with cat."
        ),
        L(
          "Chaque lettre a été décalée de 13 places dans l'alphabet : c'est le ROT13. La commande rot13 l'inverse.",
          "Each letter was shifted 13 places in the alphabet: that is ROT13. The rot13 command reverses it."
        ),
        L("Tapez rot13 /srv/projets/competences.enc", "Type rot13 /srv/projets/competences.enc"),
      ],
    },
    {
      id: "root",
      title: L("Accès root", "Root access"),
      objective: L("Trouver le service caché de la machine et vous y connecter.", "Find the machine's hidden service and connect to it."),
      lesson: L(
        "Chaque port ouvert est une porte d'entrée : on commence toujours par les compter.",
        "Every open port is a way in: you always start by counting them."
      ),
      hints: [
        L("Un service inconnu écoute sur la machine. La commande nmap liste les ports ouverts.", "An unknown service is listening on the machine. The nmap command lists open ports."),
        L(
          "Le port 1337 ne correspond à aucun service standard. La commande nc ouvre une connexion vers un port.",
          "Port 1337 matches no standard service. The nc command opens a connection to a port."
        ),
        L("Tapez nc 1337", "Type nc 1337"),
      ],
    },
  ];
  return list.map((m, i) => ({ ...m, n: String(i + 1).padStart(2, "0"), section: SECTION_OF[m.id] }));
}

export function sectionLabel(s: SectionId, lang: Lang): string {
  const fr: Record<SectionId, string> = {
    profil: "Profil",
    parcours: "Parcours",
    projets: "Projets",
    competences: "Compétences",
    contact: "Contact",
  };
  const en: Record<SectionId, string> = {
    profil: "Profile",
    parcours: "Background",
    projets: "Projects",
    competences: "Skills",
    contact: "Contact",
  };
  return (lang === "fr" ? fr : en)[s];
}

/** Noms acceptés par la commande open, en français et en anglais. */
export const SECTION_ALIASES: Record<string, SectionId> = {
  profil: "profil",
  profile: "profil",
  parcours: "parcours",
  background: "parcours",
  timeline: "parcours",
  formation: "parcours",
  education: "parcours",
  projets: "projets",
  projects: "projets",
  competences: "competences",
  "compétences": "competences",
  skills: "competences",
  contact: "contact",
};

/** Points gagnés pour une mission, selon le nombre d'indices utilisés. */
export const missionScore = (hintsUsed: number) => Math.max(MIN_POINTS_PER_FLAG, POINTS_PER_FLAG - HINT_COST * hintsUsed);
