"use client";

import { useEffect, useState } from "react";
import { MISSION_ORDER, type MissionId } from "./missions";

/** Drapeaux déjà capturés dans le jeu, relus depuis la sauvegarde locale. */
export function useCaptured(): MissionId[] | null {
  const [captured, setCaptured] = useState<MissionId[] | null>(null);
  useEffect(() => {
    try {
      const raw = localStorage.getItem("yeo-ctf-v1");
      const list = raw ? (JSON.parse(raw) as { captured?: unknown }).captured : [];
      setCaptured(Array.isArray(list) ? MISSION_ORDER.filter((m) => list.includes(m)) : []);
    } catch {
      setCaptured([]);
    }
  }, []);
  return captured;
}
