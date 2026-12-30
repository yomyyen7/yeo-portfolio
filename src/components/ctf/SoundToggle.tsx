"use client";

import { useEffect, useState } from "react";
import { onSoundChange, setSound, sfx, soundEnabled } from "@/lib/sound";
import { useI18n } from "@/lib/i18n";

export default function SoundToggle() {
  const { tr } = useI18n();
  const [on, setOn] = useState(false);
  useEffect(() => {
    setOn(soundEnabled());
    return onSoundChange(setOn);
  }, []);
  return (
    <button
      type="button"
      className="sound-btn"
      aria-pressed={on}
      onClick={() => {
        setSound(!on);
        if (!on) window.setTimeout(sfx.enter, 30);
      }}
      title={on ? tr("Couper le son", "Mute") : tr("Activer le son", "Turn sound on")}
      aria-label={on ? tr("Couper le son", "Mute") : tr("Activer le son", "Turn sound on")}
    >
      <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
        {on ? (
          <>
            <path d="M15.5 9a4 4 0 0 1 0 6" />
            <path d="M18 6.5a7.5 7.5 0 0 1 0 11" />
          </>
        ) : (
          <path d="m16 9.5 5 5m0-5-5 5" />
        )}
      </svg>
      <span className="hide-sm">{on ? tr("Son", "Sound") : tr("Muet", "Muted")}</span>
    </button>
  );
}
