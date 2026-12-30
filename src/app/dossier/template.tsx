"use client";

import { useEffect, type ReactNode } from "react";

/** Chaque changement de page rejoue une courte entrée et remonte en haut. */
export default function DossierTemplate({ children }: { children: ReactNode }) {
  useEffect(() => {
    if (!window.location.hash) window.scrollTo({ top: 0 });
  }, []);
  return <div className="rx-page">{children}</div>;
}
