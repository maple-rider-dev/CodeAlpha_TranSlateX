import { useState } from "react";
import { History, Star, Trash2, X } from "lucide-react";
import type { HistoryEntry } from "../types";

interface HistoryPanelProps {
  entries: HistoryEntry[];
  activeId?: string;
  languageName: (code: string) => string;
  onSelect: (entry: HistoryEntry) => void;
  onToggleFavorite: (id: string) => void;
  onRemove: (id: string) => void;
  onClear: () => void;
}

const timeFormat = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

export function HistoryPanel({
  entries,
  activeId,
  languageName,
  onSelect,
  onToggleFavorite,
  onRemove,
  onClear,
}: HistoryPanelProps) {
  const [filter, setFilter] = useState<"all" | "starred">("all");
  const visible = filter === "all" ? entries : entries.filter((entry) => entry.favorite);

  const sourceLabel = (entry: HistoryEntry) =>
    entry.detectedLanguage
      ? languageName(entry.detectedLanguage)
      : entry.sourceLanguage === "auto"
        ? "Detected"
        : languageName(entry.sourceLanguage);

  return (
    <section className="card history" aria-labelledby="history-title">
      <div className="history-head">
        <h2 id="history-title" className="history-title">
          <History size={18} aria-hidden="true" /> Recent translations
        </h2>
        <div className="history-controls">
          <div className="segmented" role="group" aria-label="Filter history">
            <button type="button" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>All</button>
            <button type="button" aria-pressed={filter === "starred"} onClick={() => setFilter("starred")}>
              <Star size={14} aria-hidden="true" /> Starred
            </button>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClear} disabled={entries.length === 0}>
            <Trash2 size={16} aria-hidden="true" /> Clear all
          </button>
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="history-empty">
          {filter === "starred"
            ? "Star a translation to keep it here."
            : "Your translations will appear here. They're saved only in this browser."}
        </p>
      ) : (
        <ul className="history-list">
          {visible.map((entry) => (
            <li key={entry.id} className={`history-item${entry.id === activeId ? " is-active" : ""}`}>
              <button
                type="button"
                className="history-open"
                onClick={() => onSelect(entry)}
                aria-label={`Open translation of “${entry.sourceText}” from ${sourceLabel(entry)} to ${languageName(entry.targetLanguage)}`}
              >
                <span className="history-langs">
                  {sourceLabel(entry)} <span aria-hidden="true">→</span> {languageName(entry.targetLanguage)}
                  <time dateTime={new Date(entry.createdAt).toISOString()}>{timeFormat.format(entry.createdAt)}</time>
                </span>
                <span className="history-source" dir="auto">{entry.sourceText}</span>
                <span className="history-target" dir="auto">{entry.translatedText}</span>
              </button>
              <div className="history-actions">
                <button
                  type="button"
                  className={`icon-btn icon-btn-sm${entry.favorite ? " is-starred" : ""}`}
                  onClick={() => onToggleFavorite(entry.id)}
                  aria-pressed={entry.favorite}
                  aria-label={`${entry.favorite ? "Unstar" : "Star"} “${entry.sourceText}”`}
                  title={entry.favorite ? "Unstar" : "Star"}
                >
                  <Star size={16} fill={entry.favorite ? "currentColor" : "none"} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="icon-btn icon-btn-sm"
                  onClick={() => onRemove(entry.id)}
                  aria-label={`Remove “${entry.sourceText}” from history`}
                  title="Remove"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
