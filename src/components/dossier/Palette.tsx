"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n";

export type Action = { id: string; label: string; hint?: string; group: string; run: () => void };

/** Palette de commandes : Ctrl+K (ou ⌘K) pour naviguer au clavier. */
export default function Palette({ open, onClose, actions }: { open: boolean; onClose: () => void; actions: Action[] }) {
  const { tr } = useI18n();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement | null>(null);
  const back = useRef<HTMLElement | null>(null);

  const list = useMemo(() => {
    const n = q.trim().toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");
    if (!n) return actions;
    return actions.filter((a) => `${a.label} ${a.group} ${a.hint ?? ""}`.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "").includes(n));
  }, [q, actions]);

  useEffect(() => {
    if (!open) return;
    back.current = document.activeElement as HTMLElement | null;
    setQ("");
    setSel(0);
    const t = window.setTimeout(() => input.current?.focus(), 10);
    return () => {
      window.clearTimeout(t);
      back.current?.focus?.();
    };
  }, [open]);

  useEffect(() => setSel(0), [q]);

  if (!open) return null;

  const run = (a?: Action) => {
    if (!a) return;
    onClose();
    window.setTimeout(a.run, 20);
  };

  return (
    <div className="pal-overlay" onMouseDown={onClose}>
      <div className="pal" role="dialog" aria-modal="true" aria-label={tr("Palette de commandes", "Command palette")} onMouseDown={(e) => e.stopPropagation()}>
        <div className="pal-input">
          <span aria-hidden className="accent mono">›</span>
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={tr("Aller à une section, copier l'email…", "Go to a section, copy the email…")}
            aria-controls="pal-list"
            aria-activedescendant={list[sel] ? `pal-${list[sel].id}` : undefined}
            onKeyDown={(e) => {
              if (e.key === "Escape") onClose();
              else if (e.key === "ArrowDown") {
                e.preventDefault();
                setSel((s) => Math.min(list.length - 1, s + 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setSel((s) => Math.max(0, s - 1));
              } else if (e.key === "Enter") run(list[sel]);
            }}
          />
          <kbd>Esc</kbd>
        </div>
        <ul id="pal-list" role="listbox" className="pal-list">
          {list.length === 0 && <li className="pal-empty">{tr("Aucun résultat.", "No results.")}</li>}
          {list.map((a, i) => (
            <li
              key={a.id}
              id={`pal-${a.id}`}
              role="option"
              aria-selected={i === sel}
              onMouseEnter={() => setSel(i)}
              onClick={() => run(a)}
            >
              <span className="pal-group">{a.group}</span>
              <span>{a.label}</span>
              {a.hint && <span className="pal-hint">{a.hint}</span>}
            </li>
          ))}
        </ul>
        <div className="pal-foot">
          <span><kbd>↑</kbd> <kbd>↓</kbd> {tr("naviguer", "move")}</span>
          <span><kbd>↵</kbd> {tr("ouvrir", "open")}</span>
        </div>
      </div>
    </div>
  );
}
