/** Count words; uses Intl.Segmenter when available so CJK text is counted sensibly. */
export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  if (typeof Intl.Segmenter === "function") {
    let count = 0;
    for (const segment of new Intl.Segmenter(undefined, { granularity: "word" }).segment(trimmed)) {
      if (segment.isWordLike) count += 1;
    }
    return count;
  }
  return trimmed.split(/\s+/u).length;
}

/** Lower-case and strip accents so "espanol" matches "Español". */
export function normalizeForSearch(text: string): string {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

/** crypto.randomUUID is only available in secure contexts (https/localhost). */
export function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
