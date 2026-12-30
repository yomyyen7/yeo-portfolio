"use client";

import { useEffect, type ReactNode } from "react";
import { I18nProvider } from "@/lib/i18n";

let greeted = false;

/** Un mot pour les développeurs qui ouvrent la console du navigateur. */
function useConsoleGreeting() {
  useEffect(() => {
    if (greeted) return;
    greeted = true;
    console.log(
      "%cyeo-srv%c\nVous ouvrez la console : vous êtes des nôtres.\nUn drapeau bonus se cache dans le terminal du jeu. Un indice : robots.txt.\n\nYou opened the console: you are one of us.\nA bonus flag hides in the game terminal. A hint: robots.txt.",
      "font: 700 16px monospace; color: #3ddc97",
      "font: 12px monospace; color: #8a93a2"
    );
  }, []);
}

export default function Providers({ children }: { children: ReactNode }) {
  useConsoleGreeting();
  return <I18nProvider>{children}</I18nProvider>;
}
