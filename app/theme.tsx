"use client";
import { useEffect } from "react";

const key = "roundzero-theme";
export function ThemeToggle() {
  useEffect(() => {
    const preference = window.matchMedia("(prefers-color-scheme: dark)");
    function sync() {
      let saved;
      try {
        saved = localStorage.getItem(key);
      } catch {
        // The current tab still works when storage is disabled.
        return;
      }
      document.documentElement.dataset.theme =
        saved === "dark" || saved === "light"
          ? saved
          : preference.matches
            ? "dark"
            : "light";
    }
    function storage(e: StorageEvent) {
      if (e.key === key || e.key === null) sync();
    }
    preference.addEventListener("change", sync);
    window.addEventListener("storage", storage);
    return () => {
      preference.removeEventListener("change", sync);
      window.removeEventListener("storage", storage);
    };
  }, []);
  function toggle() {
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try {
      localStorage.setItem(key, next);
    } catch {
      // Keep the in-memory choice for the current session.
    }
  }
  return (
    <button className="theme" type="button" onClick={toggle}>
      <span className="moon">
        <span className="sr-only">Switch to dark mode</span>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M20.5 14A9 9 0 0 1 10 3.5 9 9 0 1 0 20.5 14Z" />
        </svg>
      </span>
      <span className="sun">
        <span className="sr-only">Switch to light mode</span>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
        </svg>
      </span>
    </button>
  );
}
