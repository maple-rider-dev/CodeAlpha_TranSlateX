import type { HistoryEntry } from "../types";
import { readStorage, writeStorage } from "./storage";

export const HISTORY_KEY = "translatex-history-v1";
export const MAX_HISTORY = 20;

function isEntry(value: unknown): value is HistoryEntry {
  if (!value || typeof value !== "object") return false;
  const entry = value as Record<string, unknown>;
  return (
    typeof entry.id === "string" &&
    typeof entry.sourceText === "string" &&
    typeof entry.translatedText === "string" &&
    typeof entry.sourceLanguage === "string" &&
    typeof entry.targetLanguage === "string" &&
    typeof entry.createdAt === "number"
  );
}

export function loadHistory(): HistoryEntry[] {
  try {
    const saved: unknown = JSON.parse(readStorage(HISTORY_KEY) ?? "[]");
    if (!Array.isArray(saved)) return [];
    return saved
      .filter(isEntry)
      .map((entry) => ({ ...entry, detectedLanguage: entry.detectedLanguage ?? null, favorite: Boolean(entry.favorite) }))
      .slice(0, MAX_HISTORY);
  } catch {
    return [];
  }
}

export function saveHistory(entries: HistoryEntry[]): void {
  writeStorage(HISTORY_KEY, JSON.stringify(entries.slice(0, MAX_HISTORY)));
}

export function sameTranslation(
  entry: HistoryEntry,
  text: string,
  sourceLanguage: string,
  targetLanguage: string,
): boolean {
  return (
    entry.sourceText === text &&
    entry.sourceLanguage === sourceLanguage &&
    entry.targetLanguage === targetLanguage
  );
}
