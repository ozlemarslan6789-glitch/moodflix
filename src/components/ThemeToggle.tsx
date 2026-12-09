"use client";

import { Moon, Sun } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

type Theme = "light" | "dark";

function resolveTheme(): Theme {
  if (typeof window === "undefined") return "light";
  const saved = window.localStorage.getItem("moodflix-theme");
  if (saved === "light" || saved === "dark") return saved;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.classList.remove("light", "dark");
  root.classList.add(theme);
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme | null>(null);

  useEffect(() => {
    const initial = resolveTheme();
    applyTheme(initial);
    // Sync client-resolved theme once on mount.
    const frame = window.requestAnimationFrame(() => setTheme(initial));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const handleToggle = useCallback(() => {
    const next: Theme = (theme ?? resolveTheme()) === "dark" ? "light" : "dark";
    applyTheme(next);
    window.localStorage.setItem("moodflix-theme", next);
    setTheme(next);
  }, [theme]);

  const isDark = theme === "dark";

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-lg"
      onClick={handleToggle}
      aria-label={isDark ? "Açık temaya geç" : "Koyu temaya geç"}
      className="min-h-11 min-w-11 rounded-full"
    >
      {isDark ? (
        <Sun className="size-5" aria-hidden="true" />
      ) : (
        <Moon className="size-5" aria-hidden="true" />
      )}
    </Button>
  );
}
