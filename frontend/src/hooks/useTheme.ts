import { useCallback, useEffect, useState } from "react";
import { readStorage, writeStorage } from "../utils/storage";

export type Theme = "light" | "dark";
export const THEME_KEY = "translatex-theme";

function initialTheme(): Theme {
  const saved = readStorage(THEME_KEY);
  if (saved === "light" || saved === "dark") return saved;
  return typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(initialTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", theme === "dark" ? "#0b0f1a" : "#f6f7fb");
  }, [theme]);

  const toggleTheme = useCallback(() => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    writeStorage(THEME_KEY, next);
  }, [theme]);

  return { theme, toggleTheme };
}
