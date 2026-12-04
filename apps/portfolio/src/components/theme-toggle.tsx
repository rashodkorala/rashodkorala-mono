"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

type Theme = "light" | "dark";

const STORAGE_KEY = "portfolio-theme";
const THEME_EVENT = "portfolio-theme-change";

function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
  window.dispatchEvent(new Event(THEME_EVENT));
}

/** The <html> class is the source of truth; localStorage only remembers the choice. */
function subscribe(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return;
    applyTheme(event.newValue === "dark" ? "dark" : "light");
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(THEME_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(THEME_EVENT, onChange);
  };
}

const readTheme = (): Theme =>
  document.documentElement.classList.contains("dark") ? "dark" : "light";

export default function ThemeToggle() {
  /** null on the server: Lucide SVGs can differ SSR vs client, so icons wait for the browser. */
  const theme = useSyncExternalStore<Theme | null>(subscribe, readTheme, () => null);

  useEffect(() => {
    /* A saved light choice wins over the default `dark` class on <html>. */
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "light" || saved === "dark") applyTheme(saved);
  }, []);

  const nextTheme: Theme = theme === "light" ? "dark" : "light";

  const toggleTheme = () => {
    window.localStorage.setItem(STORAGE_KEY, nextTheme);
    applyTheme(nextTheme);
  };

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={theme ? `Switch to ${nextTheme} theme` : "Toggle theme"}
      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-ctrl-border bg-ctrl text-ctrl-text backdrop-blur transition hover:bg-ctrl-hover"
    >
      {theme === "dark" ? (
        <Sun className="h-4 w-4 shrink-0" strokeWidth={1.8} aria-hidden />
      ) : theme === "light" ? (
        <Moon className="h-4 w-4 shrink-0" strokeWidth={1.8} aria-hidden />
      ) : (
        <span className="block h-4 w-4 shrink-0" aria-hidden />
      )}
    </button>
  );
}
