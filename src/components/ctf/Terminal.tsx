"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { Line } from "@/lib/ctf/engine";
import { useI18n } from "@/lib/i18n";
import { sfx } from "@/lib/sound";

export type TermLine = Line & { id: number };

type Props = {
  lines: TermLine[];
  prompt: string;
  onRun: (cmd: string) => void;
  onComplete: (input: string) => { value: string; options: string[] };
  /** Vrai quand une fenêtre recouvre le terminal : il ne reprend pas le focus. */
  inactive?: boolean;
  quick: string[];
};

export default function Terminal({ lines, prompt, onRun, onComplete, inactive, quick }: Props) {
  const { tr } = useI18n();
  const [value, setValue] = useState("");
  const [options, setOptions] = useState<string[]>([]);
  const history = useRef<string[]>([]);
  const cursor = useRef(-1);
  const input = useRef<HTMLInputElement>(null);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines, options]);

  useEffect(() => {
    if (!inactive && window.matchMedia("(pointer: fine)").matches) input.current?.focus({ preventScroll: true });
  }, [inactive]);

  const submit = (cmd: string) => {
    setOptions([]);
    if (cmd.trim()) {
      history.current = [...history.current.filter((h) => h !== cmd), cmd].slice(-50);
    }
    cursor.current = -1;
    setValue("");
    onRun(cmd);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      submit(value);
    } else if (e.key === "Tab") {
      e.preventDefault();
      const r = onComplete(value);
      setValue(r.value);
      setOptions(r.options);
    } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      const h = history.current;
      if (!h.length) return;
      e.preventDefault();
      let i = cursor.current;
      if (e.key === "ArrowUp") i = i < 0 ? h.length - 1 : Math.max(0, i - 1);
      else i = i < 0 ? -1 : i + 1 >= h.length ? -1 : i + 1;
      cursor.current = i;
      setValue(i < 0 ? "" : h[i]);
    } else if (e.key === "l" && e.ctrlKey) {
      e.preventDefault();
      submit("clear");
    } else if (e.key === "c" && e.ctrlKey && !window.getSelection()?.toString()) {
      e.preventDefault();
      setValue("");
      setOptions([]);
    }
  };

  const focusInput = () => {
    if (!window.getSelection()?.toString()) input.current?.focus({ preventScroll: true });
  };

  return (
    <div className="term">
      <div className="term-bar">
        <span className="term-lights" aria-hidden>
          <i />
          <i />
          <i />
        </span>
        <span className="mono dim">{prompt.replace(/\$$/, "")}</span>
        <span className="term-hint dim">
          <kbd>Tab</kbd> {tr("compléter", "complete")} · <kbd>↑</kbd> {tr("historique", "history")}
        </span>
      </div>

      <div ref={scroller} className="term-body" onClick={focusInput} role="log" aria-live="polite" aria-label={tr("Sortie du terminal", "Terminal output")}>
        {lines.map((l) => (
          <TermRow key={l.id} line={l} />
        ))}
        <div className="term-input">
          <label htmlFor="term-input" className="tl-prompt">
            {prompt}
          </label>
          <input
            ref={input}
            id="term-input"
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              sfx.key();
              if (options.length) setOptions([]);
            }}
            onKeyDown={onKeyDown}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="send"
            aria-label={tr("Commande", "Command")}
            placeholder={lines.length < 14 ? tr("tapez une commande…", "type a command…") : undefined}
          />
        </div>
        {options.length > 0 && (
          <div className="term-options mono">
            {options.map((o) => (
              <span key={o}>{o}</span>
            ))}
          </div>
        )}
      </div>

      <div className="term-quick" aria-label={tr("Commandes rapides", "Quick commands")}>
        {quick.map((q) => (
          <button key={q} type="button" className="mono" onClick={() => submit(q)}>
            {q}
          </button>
        ))}
      </div>
    </div>
  );
}

function TermRow({ line }: { line: TermLine }) {
  if (line.kind === "gap") return <div className="tl gap" />;
  if (line.kind === "input")
    return (
      <div className="tl in">
        <span className="tl-prompt">{line.prompt}</span> {line.parts.map((p) => p.text).join("")}
      </div>
    );
  return (
    <div className={`tl${line.kind === "flag" ? " flag" : ""}`}>
      {line.parts.map((p, i) =>
        p.href ? (
          <a key={i} href={p.href} className={`t-link${p.tone ? ` t-${p.tone}` : ""}`} target={p.href.startsWith("mailto") ? undefined : "_blank"} rel="noreferrer">
            {p.text}
          </a>
        ) : (
          <span key={i} className={p.tone ? `t-${p.tone}` : undefined}>
            {p.text}
          </span>
        )
      )}
    </div>
  );
}
