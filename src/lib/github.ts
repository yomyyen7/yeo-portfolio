"use client";

import { useEffect, useState } from "react";
import { profile } from "@/lib/data";

export type Repo = {
  id: number;
  name: string;
  html_url: string;
  description: string | null;
  language: string | null;
  fork: boolean;
  pushed_at: string;
  stargazers_count: number;
};

type State<T> = { data: T | null; failed: boolean };

/** Lecture de l'API publique GitHub, avec cache de session pour ménager le quota. */
function useGitHub<T>(path: string, key: string, transform: (raw: T) => T = (x) => x): State<T> {
  const [state, setState] = useState<State<T>>({ data: null, failed: false });
  useEffect(() => {
    try {
      const cached = sessionStorage.getItem(key);
      if (cached) {
        setState({ data: JSON.parse(cached), failed: false });
        return;
      }
    } catch {
      /* stockage indisponible : on interroge simplement l'API */
    }
    const ctl = new AbortController();
    fetch(`https://api.github.com/users/${profile.githubUser}${path}`, { signal: ctl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((raw: T) => {
        const data = transform(raw);
        setState({ data, failed: false });
        try {
          sessionStorage.setItem(key, JSON.stringify(data));
        } catch {
          /* sans cache, rien de grave */
        }
      })
      .catch((e) => e.name !== "AbortError" && setState({ data: null, failed: true }));
    return () => ctl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, key]);
  return state;
}

export const useRepos = () =>
  useGitHub<Repo[]>("/repos?sort=pushed&per_page=30", "gh-repos-v3", (list) => [...list].sort((a, b) => Number(a.fork) - Number(b.fork)));

export const LANG_COLORS: Record<string, string> = {
  Dart: "#00b4ab",
  Python: "#3572a5",
  JavaScript: "#f1e05a",
  TypeScript: "#3178c6",
  Java: "#b07219",
  Kotlin: "#a97bff",
  HTML: "#e34c26",
  CSS: "#663399",
};
