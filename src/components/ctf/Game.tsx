"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { complete, initialState, prompt, run, totalScore, welcome, type GameState, type Line } from "@/lib/ctf/engine";
import { HOST, HOST_IP } from "@/lib/ctf/fs";
import { MISSION_ORDER, SECTION_OF, type MissionId, type SectionId } from "@/lib/ctf/missions";
import { useI18n } from "@/lib/i18n";
import LangToggle from "@/components/LangToggle";
import Terminal, { type TermLine } from "./Terminal";
import { FlagMeter, IntelPanel, MissionPanel, Timer } from "./Panels";
import { Reader, Victory } from "./Overlays";
import Title from "./Title";
import Capture from "./Capture";
import SoundToggle from "./SoundToggle";
import { sfx } from "@/lib/sound";

const STORAGE_KEY = "yeo-ctf-v1";
const MAX_LINES = 400;

type Tab = "missions" | "terminal" | "dossier";

/** Relit une progression sauvegardée, en ignorant tout ce qui n'a pas la bonne forme. */
function loadState(): GameState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Partial<GameState>;
    const base = initialState();
    return {
      cwd: typeof s.cwd === "string" ? s.cwd : base.cwd,
      user: s.user === "yeo" ? "yeo" : "guest",
      captured: Array.isArray(s.captured) ? MISSION_ORDER.filter((m) => s.captured!.includes(m)) : [],
      hints: typeof s.hints === "object" && s.hints ? s.hints : {},
      startedAt: typeof s.startedAt === "number" ? s.startedAt : null,
      finishedAt: typeof s.finishedAt === "number" ? s.finishedAt : null,
      bonus: s.bonus === true,
    };
  } catch {
    return null;
  }
}

export default function Game() {
  const { lang, setLang, tr } = useI18n();
  const router = useRouter();
  const [state, setState] = useState<GameState>(initialState);
  const [loaded, setLoaded] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [lines, setLines] = useState<TermLine[]>([]);
  const [reader, setReader] = useState<SectionId | null>(null);
  const [victory, setVictory] = useState(false);
  const [toast, setToast] = useState<{ key: number; mission: MissionId | "bonus" } | null>(null);
  const [fresh, setFresh] = useState<SectionId | null>(null);
  const [tab, setTab] = useState<Tab>("terminal");
  const nextId = useRef(0);
  const timers = useRef<number[]>([]);

  const tag = useCallback((ls: Line[]): TermLine[] => ls.map((l) => ({ ...l, id: nextId.current++ })), []);

  useEffect(() => {
    const saved = loadState();
    if (saved) setState(saved);
    setLoaded(true);
    const pending = timers.current;
    return () => pending.forEach((t) => window.clearTimeout(t));
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* sans stockage, la partie ne sera simplement pas reprise */
    }
  }, [state, loaded]);

  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));

  const start = () => {
    setPlaying(true);
    setTab("terminal");
    setLines((prev) => (prev.length ? prev : tag(welcome(lang, state.captured.length ? state : null))));
  };

  const restart = () => {
    const fresh = initialState();
    setState(fresh);
    setVictory(false);
    setReader(null);
    setFresh(null);
    setLines(tag(welcome(lang, null)));
    setPlaying(true);
    setTab("terminal");
  };

  const execute = (raw: string) => {
    const echo: Line = { kind: "input", prompt: prompt(state), parts: [{ text: raw }] };
    const res = run(raw, state, lang);
    let out: Line[] = [echo, ...res.lines];
    let cleared = false;
    const failed = res.lines.some((l) => l.parts.some((p) => p.tone === "err"));
    if (!res.effects.some((fx) => fx.type === "captured" || fx.type === "bonus")) (failed ? sfx.error : sfx.enter)();
    for (const fx of res.effects) {
      switch (fx.type) {
        case "clear":
          cleared = true;
          out = [];
          break;
        case "open":
          setReader(fx.section);
          break;
        case "recruiter":
          later(() => router.push("/dossier"), 350);
          break;
        case "lang":
          setLang(fx.lang);
          out.push({ parts: [{ text: fx.lang === "fr" ? "Langue : français." : "Language: English.", tone: "dim" }] });
          break;
        case "reset":
          restart();
          return;
        case "captured": {
          const section = SECTION_OF[fx.mission];
          sfx.flag();
          later(() => setToast({ key: Date.now(), mission: fx.mission }), 250);
          setFresh(section);
          later(() => setFresh((f) => (f === section ? null : f)), 1600);
          break;
        }
        case "bonus":
          sfx.flag();
          later(() => setToast({ key: Date.now(), mission: "bonus" }), 250);
          break;
        case "victory":
          later(() => (sfx.victory(), setVictory(true)), 3000);
          break;
      }
    }
    setState(res.state);
    setLines((prev) => (cleared ? [] : [...prev, ...tag(out)].slice(-MAX_LINES)));
  };

  const endCapture = useCallback(() => setToast(null), []);

  const openSection = (s: SectionId) => setReader(s);

  return (
    <div className="ctf" data-tab={tab}>
      <header className="ctf-top">
        <Link href="/" className="brand" onClick={(e) => (e.preventDefault(), setPlaying(false))}>
          <span className="brand-mark" aria-hidden />
          <span>
            <span className="hide-sm">{tr("Opération", "Operation")} </span>YEO
          </span>
        </Link>
        <span className="target mono dim hide-md">
          {tr("cible", "target")} {HOST} · {HOST_IP}
        </span>
        <div className="top-stats">
          <div className="stat">
            <span className="stat-label">{tr("Drapeaux", "Flags")}</span>
            <FlagMeter state={state} />
          </div>
          <div className="stat">
            <span className="stat-label">{tr("Temps", "Time")}</span>
            <span className="mono">
              <Timer state={state} />
            </span>
          </div>
          <div className="stat hide-sm">
            <span className="stat-label">Score</span>
            <span className="mono">{totalScore(state)}</span>
          </div>
        </div>
        <div className="top-actions">
          <SoundToggle />
          <LangToggle />
          <Link href="/dossier" className="btn small">
            <span className="hide-sm">{tr("Mode recruteur", "Recruiter mode")}</span>
            <span className="only-sm">{tr("Recruteur", "Recruiter")}</span>
          </Link>
        </div>
      </header>

      <main className="ctf-main">
        <aside className="pane pane-missions" aria-label={tr("Missions", "Missions")}>
          <MissionPanel state={state} onHint={() => (setTab("terminal"), execute("hint"))} />
        </aside>
        <section className="pane pane-terminal" aria-label="Terminal">
          <Terminal
            lines={lines}
            prompt={prompt(state)}
            onRun={execute}
            onComplete={(v) => complete(v, state, lang)}
            inactive={!playing || Boolean(reader) || victory || Boolean(toast)}
            quick={["help", "mission", "hint", "ls -a", "clear"]}
          />
        </section>
        <aside className="pane pane-dossier" aria-label={tr("Dossier", "File")}>
          <IntelPanel state={state} onOpen={openSection} fresh={fresh} />
        </aside>
      </main>

      <nav className="ctf-tabs" aria-label={tr("Vues", "Views")}>
        {(
          [
            ["missions", tr("Missions", "Missions")],
            ["terminal", "Terminal"],
            ["dossier", tr("Dossier", "File")],
          ] as [Tab, string][]
        ).map(([id, label]) => (
          <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}>
            {label}
            {id === "dossier" && state.captured.length > 0 && <span className="badge">{state.captured.length}</span>}
          </button>
        ))}
      </nav>

      {!playing && <Title state={state} onStart={start} onRestart={restart} />}
      {reader && <Reader section={reader} state={state} onClose={() => setReader(null)} onGo={setReader} />}
      {victory && <Victory state={state} onClose={() => setVictory(false)} onRestart={restart} />}
      {toast && <Capture key={toast.key} mission={toast.mission} onDone={endCapture} />}
    </div>
  );
}
