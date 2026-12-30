"use client";

/**
 * Effets sonores synthétisés avec Web Audio : aucun fichier à charger.
 * Le son est coupé par défaut tant que le visiteur ne l'a pas activé.
 */

const KEY = "yeo-sound";
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let enabled: boolean | null = null;
const listeners = new Set<(on: boolean) => void>();

export function soundEnabled(): boolean {
  if (enabled === null) {
    try {
      enabled = localStorage.getItem(KEY) === "on";
    } catch {
      enabled = false;
    }
  }
  return enabled;
}

export function setSound(on: boolean) {
  enabled = on;
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    /* le choix ne sera pas mémorisé */
  }
  if (on) audio();
  listeners.forEach((fn) => fn(on));
}

export function onSoundChange(fn: (on: boolean) => void) {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.22;
    master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

type Tone = { f: number; to?: number; t?: number; d: number; type?: OscillatorType; v?: number };

function play(tones: Tone[]) {
  if (!soundEnabled()) return;
  const a = audio();
  if (!a || !master) return;
  const now = a.currentTime;
  for (const tn of tones) {
    const start = now + (tn.t ?? 0);
    const osc = a.createOscillator();
    const g = a.createGain();
    osc.type = tn.type ?? "sine";
    osc.frequency.setValueAtTime(tn.f, start);
    if (tn.to) osc.frequency.exponentialRampToValueAtTime(tn.to, start + tn.d);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(tn.v ?? 0.5, start + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, start + tn.d);
    osc.connect(g).connect(master);
    osc.start(start);
    osc.stop(start + tn.d + 0.02);
  }
}

let lastKey = 0;
export const sfx = {
  key() {
    const t = performance.now();
    if (t - lastKey < 35) return;
    lastKey = t;
    play([{ f: 1800 + Math.random() * 600, d: 0.025, type: "square", v: 0.05 }]);
  },
  enter: () => play([{ f: 520, to: 780, d: 0.07, type: "triangle", v: 0.18 }]),
  error: () => play([{ f: 180, to: 120, d: 0.18, type: "sawtooth", v: 0.14 }]),
  hover: () => play([{ f: 2400, d: 0.02, type: "sine", v: 0.05 }]),
  boot: () =>
    play([
      { f: 110, to: 220, d: 0.5, type: "sawtooth", v: 0.08 },
      { f: 440, t: 0.35, d: 0.1, type: "square", v: 0.06 },
      { f: 660, t: 0.47, d: 0.1, type: "square", v: 0.06 },
      { f: 880, t: 0.59, d: 0.22, type: "triangle", v: 0.16 },
    ]),
  flag: () =>
    play([
      { f: 523.25, d: 0.16, type: "triangle", v: 0.3 },
      { f: 659.25, t: 0.1, d: 0.16, type: "triangle", v: 0.3 },
      { f: 783.99, t: 0.2, d: 0.16, type: "triangle", v: 0.3 },
      { f: 1046.5, t: 0.3, d: 0.5, type: "triangle", v: 0.34 },
      { f: 1567.98, t: 0.3, d: 0.5, type: "sine", v: 0.12 },
    ]),
  victory: () =>
    play(
      [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5].map((f, i) => ({ f, t: i * 0.11, d: i === 6 ? 0.9 : 0.18, type: "triangle" as const, v: 0.28 }))
    ),
};
