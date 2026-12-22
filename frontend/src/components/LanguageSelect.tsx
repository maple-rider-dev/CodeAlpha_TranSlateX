import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import type { Language } from "../types";
import { normalizeForSearch } from "../utils/text";

export const AUTO = "auto";

interface LanguageSelectProps {
  /** Visible caption, e.g. "From" or "To". */
  label: string;
  value: string;
  languages: Language[];
  onChange: (code: string) => void;
  allowAuto?: boolean;
  detectedLanguage?: string | null;
  disabled?: boolean;
  /** Text shown while the language list is unavailable. */
  placeholder?: string;
  align?: "start" | "end";
}

interface Option {
  code: string;
  name: string;
  hint: string;
}

/** A searchable language picker: button + popover with an ARIA combobox/listbox. */
export function LanguageSelect({
  label,
  value,
  languages,
  onChange,
  allowAuto = false,
  detectedLanguage = null,
  disabled = false,
  placeholder = "Loading…",
  align = "start",
}: LanguageSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const baseId = useId().replace(/:/g, "");
  const listId = `${baseId}-listbox`;
  const optionId = (code: string) => `${baseId}-option-${code}`;

  const nameOf = (code: string | null) =>
    code ? languages.find((language) => language.code === code)?.name ?? null : null;
  const detectedName = nameOf(detectedLanguage) ?? detectedLanguage;

  const allOptions = useMemo<Option[]>(() => [
    ...(allowAuto
      ? [{ code: AUTO, name: "Detect language", hint: detectedName ? `${detectedName} detected` : "Automatic" }]
      : []),
    ...languages.map((language) => ({ code: language.code, name: language.name, hint: language.native_name })),
  ], [allowAuto, detectedName, languages]);

  const options = useMemo(() => {
    const needle = normalizeForSearch(query.trim());
    if (!needle) return allOptions;
    return allOptions.filter((option) =>
      normalizeForSearch(`${option.name} ${option.hint} ${option.code}`).includes(needle),
    );
  }, [allOptions, query]);

  const displayName =
    value === AUTO
      ? detectedName ? `${detectedName} (detected)` : "Detect language"
      : nameOf(value) ?? (languages.length ? value : placeholder);

  const openMenu = () => {
    setQuery("");
    setActiveIndex(Math.max(0, allOptions.findIndex((option) => option.code === value)));
    setOpen(true);
  };

  const close = (returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) triggerRef.current?.focus();
  };

  const select = (code: string) => {
    close(true);
    if (code !== value) onChange(code);
  };

  useEffect(() => {
    if (!open) return;
    searchRef.current?.focus();
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const active = listRef.current?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`);
    active?.scrollIntoView?.({ block: "nearest" });
  }, [activeIndex, open]);

  const onSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        setActiveIndex((index) => Math.min(index + 1, options.length - 1));
        break;
      case "ArrowUp":
        event.preventDefault();
        setActiveIndex((index) => Math.max(index - 1, 0));
        break;
      case "PageDown":
        event.preventDefault();
        setActiveIndex((index) => Math.min(index + 8, options.length - 1));
        break;
      case "PageUp":
        event.preventDefault();
        setActiveIndex((index) => Math.max(index - 8, 0));
        break;
      case "Enter": {
        event.preventDefault();
        const option = options[activeIndex];
        if (option) select(option.code);
        break;
      }
      case "Escape":
        event.preventDefault();
        event.stopPropagation();
        close(true);
        break;
      case "Tab":
        setOpen(false);
        break;
    }
  };

  const onTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if ((event.key === "ArrowDown" || event.key === "ArrowUp") && !open) {
      event.preventDefault();
      openMenu();
    }
  };

  const activeOption = options[activeIndex];

  return (
    <div className={`lang-select${align === "end" ? " align-end" : ""}`} ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className="lang-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${label}: ${displayName}`}
        disabled={disabled}
        onClick={() => (open ? close(false) : openMenu())}
        onKeyDown={onTriggerKeyDown}
      >
        <span className="lang-trigger-caption" aria-hidden="true">{label}</span>
        <span className="lang-trigger-value" aria-hidden="true">{displayName}</span>
        <ChevronDown className="lang-trigger-chevron" size={18} aria-hidden="true" />
      </button>

      {open && (
        <div className="lang-popover" role="dialog" aria-label={`Choose the ${label.toLowerCase()} language`}>
          <div className="lang-search">
            <Search size={16} aria-hidden="true" />
            <input
              ref={searchRef}
              type="text"
              role="combobox"
              aria-expanded="true"
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={activeOption ? optionId(activeOption.code) : undefined}
              aria-label={`Search ${label.toLowerCase()} languages`}
              placeholder="Search languages"
              autoComplete="off"
              spellCheck={false}
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActiveIndex(0);
              }}
              onKeyDown={onSearchKeyDown}
            />
          </div>
          <ul id={listId} ref={listRef} role="listbox" aria-label={`${label} languages`} className="lang-list">
            {options.map((option, index) => {
              const selected = option.code === value;
              return (
                <li
                  key={option.code}
                  id={optionId(option.code)}
                  role="option"
                  aria-selected={selected}
                  data-index={index}
                  className={`lang-option${index === activeIndex ? " is-active" : ""}${selected ? " is-selected" : ""}`}
                  // Keep focus in the search box so keyboard navigation keeps working.
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseMove={() => setActiveIndex(index)}
                  onClick={() => select(option.code)}
                >
                  <span className="lang-option-name">{option.name}</span>
                  <span className="lang-option-hint">{option.hint}</span>
                  {selected && <Check className="lang-option-check" size={16} aria-hidden="true" />}
                </li>
              );
            })}
          </ul>
          {options.length === 0 && (
            <p className="lang-empty" role="status">No languages match “{query.trim()}”.</p>
          )}
        </div>
      )}
    </div>
  );
}
