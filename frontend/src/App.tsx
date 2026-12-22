import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import {
  ArrowLeftRight, Check, CircleAlert, ClipboardPaste, Copy, Download, LoaderCircle,
  RotateCw, Square, Star, Volume2, WifiOff, X,
} from "lucide-react";
import { Footer } from "./components/Footer";
import { Header, type ServiceStatus } from "./components/Header";
import { HistoryPanel } from "./components/HistoryPanel";
import { AUTO, LanguageSelect } from "./components/LanguageSelect";
import { useSpeech } from "./hooks/useSpeech";
import { useTheme } from "./hooks/useTheme";
import { getHealth, getLanguages, translateText } from "./services/translationApi";
import type { HistoryEntry, Language, Provider } from "./types";
import { copyText } from "./utils/clipboard";
import { loadHistory, MAX_HISTORY, sameTranslation, saveHistory } from "./utils/history";
import { countWords, createId } from "./utils/text";

const DEFAULT_MAX_LENGTH = 5000;
const DEFAULT_TARGET = "es";
const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.userAgent);
const MOD_KEY = isMac ? "⌘" : "Ctrl";

/** What the currently displayed output is a translation of. */
interface TranslatedFor {
  text: string;
  source: string;
  target: string;
}

function App() {
  const { theme, toggleTheme } = useTheme();
  const { supported: speechSupported, speakingId, toggle: toggleSpeech, stop: stopSpeech } = useSpeech();

  const [languages, setLanguages] = useState<Language[]>([]);
  const [provider, setProvider] = useState<Provider | null>(null);
  const [maxLength, setMaxLength] = useState(DEFAULT_MAX_LENGTH);
  const [serviceStatus, setServiceStatus] = useState<ServiceStatus>("connecting");

  const [source, setSource] = useState(AUTO);
  const [target, setTarget] = useState(DEFAULT_TARGET);
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [translatedFor, setTranslatedFor] = useState<TranslatedFor | null>(null);
  const [detected, setDetected] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [toast, setToast] = useState("");
  const [history, setHistory] = useState<HistoryEntry[]>(loadHistory);
  const [swapTurns, setSwapTurns] = useState(0);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  // Incremented for every request; responses from superseded requests are ignored.
  const requestRef = useRef(0);
  const copiedTimer = useRef<number>();
  const toastTimer = useRef<number>();

  // ---------------------------------------------------------------- service
  const loadService = useCallback(async () => {
    setServiceStatus("connecting");
    try {
      const [availableLanguages, health] = await Promise.all([getLanguages(), getHealth()]);
      setLanguages(availableLanguages);
      setProvider(health.provider);
      setMaxLength(health.max_text_length || DEFAULT_MAX_LENGTH);
      setServiceStatus("online");
    } catch {
      setServiceStatus("offline");
    }
  }, []);

  useEffect(() => {
    void loadService();
  }, [loadService]);

  useEffect(() => saveHistory(history), [history]);

  useEffect(() => () => {
    window.clearTimeout(copiedTimer.current);
    window.clearTimeout(toastTimer.current);
  }, []);

  // ---------------------------------------------------------------- helpers
  const languageName = useCallback(
    (code: string) => languages.find((language) => language.code === code)?.name ?? code,
    [languages],
  );

  const notify = useCallback((message: string) => {
    setToast(message);
    setAnnouncement(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 3200);
  }, []);

  const trimmedInput = input.trim();
  const effectiveSource = source === AUTO ? detected : source;
  const isStale = Boolean(output) && (
    !translatedFor ||
    translatedFor.text !== trimmedInput ||
    translatedFor.source !== source ||
    translatedFor.target !== target
  );
  const wordCount = useMemo(() => countWords(input), [input]);
  const nearLimit = input.length >= maxLength * 0.9;
  const canSwap = Boolean(effectiveSource) && effectiveSource !== target && languages.length > 0 && !loading;

  const currentEntry = translatedFor && !isStale
    ? history.find((entry) => sameTranslation(entry, translatedFor.text, translatedFor.source, translatedFor.target))
    : undefined;

  // ---------------------------------------------------------------- translate
  const runTranslation = useCallback(async (from: string, to: string) => {
    const text = input.trim();
    if (!text) {
      setError("Please enter some text to translate.");
      textareaRef.current?.focus();
      return;
    }
    if (from === to) {
      setError("The source and target languages are the same. Choose a different language to translate into.");
      return;
    }
    if (text.length > maxLength) {
      setError(`Text must be ${maxLength.toLocaleString()} characters or fewer.`);
      return;
    }

    const requestId = ++requestRef.current;
    setLoading(true);
    setError("");
    setCopied(false);
    stopSpeech();
    try {
      const response = await translateText(text, from, to);
      if (requestId !== requestRef.current) return;
      const detectedLanguage = from === AUTO ? response.detected_source_language : null;
      setOutput(response.translated_text);
      setTranslatedFor({ text, source: from, target: to });
      setDetected(detectedLanguage);
      setProvider(response.provider);
      setHistory((previous) => {
        const existing = previous.find((entry) => sameTranslation(entry, text, from, to));
        const entry: HistoryEntry = {
          id: existing?.id ?? createId(),
          sourceText: text,
          translatedText: response.translated_text,
          sourceLanguage: from,
          detectedLanguage,
          targetLanguage: to,
          createdAt: Date.now(),
          favorite: existing?.favorite ?? false,
        };
        return [entry, ...previous.filter((item) => item !== existing)].slice(0, MAX_HISTORY);
      });
      setAnnouncement("Translation ready.");
    } catch (reason) {
      if (requestId !== requestRef.current) return;
      setError(reason instanceof Error ? reason.message : "Translation failed. Please try again.");
    } finally {
      if (requestId === requestRef.current) setLoading(false);
    }
  }, [input, maxLength, stopSpeech]);

  const handleTranslate = () => {
    if (!loading) void runTranslation(source, target);
  };

  /** After a language change, refresh an existing translation automatically. */
  const retranslateIfShowing = (from: string, to: string) => {
    if (output && trimmedInput) void runTranslation(from, to);
  };

  const onInputKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      handleTranslate();
    }
  };

  // ---------------------------------------------------------------- languages
  const changeSource = (code: string) => {
    let nextTarget = target;
    // Picking the current target as the source swaps the pair instead of erroring.
    if (code === target) {
      nextTarget = source !== AUTO ? source : detected && detected !== code ? detected : code === "en" ? "es" : "en";
    }
    setSource(code);
    setTarget(nextTarget);
    setDetected(null);
    setError("");
    retranslateIfShowing(code, nextTarget);
  };

  const changeTarget = (code: string) => {
    let nextSource = source;
    if (code === source) {
      nextSource = target;
      setDetected(null);
    }
    setTarget(code);
    setSource(nextSource);
    setError("");
    retranslateIfShowing(nextSource, code);
  };

  const swapLanguages = () => {
    if (!canSwap || !effectiveSource) return;
    const nextSource = target;
    const nextTarget = effectiveSource;
    stopSpeech();
    setSource(nextSource);
    setTarget(nextTarget);
    setDetected(null);
    setError("");
    setCopied(false);
    if (output) {
      // The original text is, by definition, the translation of the output.
      setInput(output);
      setOutput(input);
      setTranslatedFor(isStale ? null : { text: output.trim(), source: nextSource, target: nextTarget });
    }
    setSwapTurns((turns) => turns + 1);
    setAnnouncement(`Swapped. Now translating ${languageName(nextSource)} to ${languageName(nextTarget)}.`);
  };

  // ---------------------------------------------------------------- input actions
  const updateInput = (text: string) => {
    setInput(text.slice(0, maxLength));
    if (error) setError("");
  };

  const clearAll = () => {
    requestRef.current += 1;
    setLoading(false);
    stopSpeech();
    setInput("");
    setOutput("");
    setTranslatedFor(null);
    setDetected(null);
    setError("");
    setCopied(false);
    textareaRef.current?.focus();
    setAnnouncement("Text cleared.");
  };

  const pasteInput = async () => {
    if (!navigator.clipboard?.readText) {
      notify(`Pasting isn't supported here. Press ${MOD_KEY}+V instead.`);
      return;
    }
    try {
      const text = await navigator.clipboard.readText();
      if (!text) {
        notify("Your clipboard is empty.");
        return;
      }
      const field = textareaRef.current;
      const start = field?.selectionStart ?? input.length;
      const end = field?.selectionEnd ?? input.length;
      updateInput(input.slice(0, start) + text + input.slice(end));
      field?.focus();
    } catch {
      notify(`Clipboard access was blocked. Press ${MOD_KEY}+V to paste instead.`);
    }
  };

  // ---------------------------------------------------------------- output actions
  const copyOutput = async () => {
    if (!output) return;
    if (await copyText(output)) {
      setCopied(true);
      setAnnouncement("Translation copied to clipboard.");
      window.clearTimeout(copiedTimer.current);
      copiedTimer.current = window.setTimeout(() => setCopied(false), 2000);
    } else {
      setError("Couldn't access the clipboard. Select the translation and copy it manually.");
    }
  };

  const speak = (side: "source" | "target") => {
    const isSource = side === "source";
    const lang = isSource ? effectiveSource ?? undefined : target;
    toggleSpeech({
      id: side,
      text: isSource ? trimmedInput : output,
      lang,
      languageLabel: lang ? languageName(lang) : undefined,
      onError: notify,
    });
  };

  const downloadOutput = () => {
    if (!output) return;
    const from = effectiveSource ? languageName(effectiveSource) : "Detected language";
    const content =
      `TranSlateX translation\n${from} → ${languageName(target)}\n\n` +
      `Original:\n${input}\n\nTranslation:\n${output}\n`;
    const href = URL.createObjectURL(new Blob([content], { type: "text/plain;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = href;
    anchor.download = "translatex-translation.txt";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(href);
    notify("Translation downloaded.");
  };

  // ---------------------------------------------------------------- history
  const toggleFavorite = (id: string) => {
    setHistory((previous) => previous.map((entry) =>
      entry.id === id ? { ...entry, favorite: !entry.favorite } : entry,
    ));
  };

  const openEntry = (entry: HistoryEntry) => {
    requestRef.current += 1;
    setLoading(false);
    stopSpeech();
    setInput(entry.sourceText);
    setOutput(entry.translatedText);
    setSource(entry.sourceLanguage);
    setTarget(entry.targetLanguage);
    setDetected(entry.detectedLanguage);
    setTranslatedFor({ text: entry.sourceText, source: entry.sourceLanguage, target: entry.targetLanguage });
    setError("");
    setCopied(false);
    textareaRef.current?.focus();
  };

  const removeEntry = (id: string) => {
    setHistory((previous) => previous.filter((entry) => entry.id !== id));
  };

  const clearHistory = () => {
    setHistory([]);
    notify("History cleared.");
  };

  // ---------------------------------------------------------------- render
  const languagesUnavailable = languages.length === 0;
  const selectPlaceholder = serviceStatus === "offline" ? "Unavailable" : "Loading…";
  const swapTitle = canSwap
    ? "Swap languages"
    : source === AUTO && !detected
      ? "Choose a source language or translate first to swap"
      : "Swap languages";

  return (
    <div className="app">
      <a className="skip-link" href="#translator">Skip to translator</a>
      <Header theme={theme} onToggleTheme={toggleTheme} status={serviceStatus} provider={provider} />

      <main className="container main" id="main">
        <section className="hero">
          <h1>
            Translate anything, <span className="gradient-text">instantly.</span>
          </h1>
          <p>
            Fast, free translation across {languages.length || "75+"} languages, with automatic language
            detection, text-to-speech and one-click copy.
          </p>
        </section>

        {serviceStatus === "offline" && (
          <div className="banner banner-error" role="alert">
            <WifiOff size={20} aria-hidden="true" />
            <div className="banner-body">
              <strong>Can't connect to the TranSlateX server.</strong>
              <span>Start the backend (see README) and check your connection, then try again.</span>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => void loadService()}>
              <RotateCw size={16} aria-hidden="true" /> Retry
            </button>
          </div>
        )}

        <section className="card translator" id="translator" aria-label="Translator">
          <div className="lang-bar">
            <LanguageSelect
              label="From"
              value={source}
              languages={languages}
              onChange={changeSource}
              allowAuto
              detectedLanguage={detected}
              disabled={languagesUnavailable}
              placeholder={selectPlaceholder}
            />
            <button
              type="button"
              className="swap-btn"
              onClick={swapLanguages}
              disabled={!canSwap}
              aria-label="Swap languages"
              title={swapTitle}
            >
              <ArrowLeftRight
                size={20}
                aria-hidden="true"
                style={{ transform: `rotate(${swapTurns * 180}deg)` }}
              />
            </button>
            <LanguageSelect
              label="To"
              value={target}
              languages={languages}
              onChange={changeTarget}
              disabled={languagesUnavailable}
              placeholder={selectPlaceholder}
              align="end"
            />
          </div>

          <div className="panes">
            {/* Source */}
            <div className="pane pane-source">
              <label htmlFor="source-text" className="sr-only">Text to translate</label>
              <textarea
                id="source-text"
                ref={textareaRef}
                className="pane-textarea"
                value={input}
                onChange={(event) => updateInput(event.target.value)}
                onKeyDown={onInputKeyDown}
                placeholder="Type or paste text to translate…"
                maxLength={maxLength}
                dir="auto"
                spellCheck
                aria-describedby="source-count"
                lang={effectiveSource ?? undefined}
              />
              {input && (
                <button
                  type="button"
                  className="icon-btn clear-btn"
                  onClick={clearAll}
                  aria-label="Clear text"
                  title="Clear text"
                >
                  <X size={20} aria-hidden="true" />
                </button>
              )}
              <div className="pane-footer">
                <div className="pane-tools">
                  <button
                    type="button"
                    className={`tool-btn${speakingId === "source" ? " is-active" : ""}`}
                    onClick={() => speak("source")}
                    disabled={!trimmedInput || !speechSupported}
                    aria-label={speakingId === "source" ? "Stop listening to source text" : "Listen to source text"}
                    title={speechSupported ? "Listen" : "Text-to-speech isn't supported in this browser"}
                  >
                    {speakingId === "source" ? <Square size={18} aria-hidden="true" /> : <Volume2 size={18} aria-hidden="true" />}
                  </button>
                  <button
                    type="button"
                    className="tool-btn"
                    onClick={() => void pasteInput()}
                    aria-label="Paste from clipboard"
                    title="Paste"
                  >
                    <ClipboardPaste size={18} aria-hidden="true" />
                  </button>
                  {source === AUTO && detected && !isStale && (
                    <span className="chip">Detected: {languageName(detected)}</span>
                  )}
                </div>
                <span id="source-count" className={`counter${nearLimit ? " is-warning" : ""}`}>
                  {wordCount.toLocaleString()} {wordCount === 1 ? "word" : "words"}
                  <span aria-hidden="true"> · </span>
                  <span className="sr-only">, </span>
                  {input.length.toLocaleString()} / {maxLength.toLocaleString()}
                  <span className="sr-only"> characters</span>
                </span>
              </div>
            </div>

            {/* Translation */}
            <div className="pane pane-target" aria-busy={loading} aria-label="Translation" role="region">
              <div className="pane-output">
                {loading ? (
                  <div className="skeleton" aria-hidden="true">
                    <span /><span /><span />
                  </div>
                ) : output ? (
                  <p
                    key={output}
                    className={`output-text fade-in${isStale ? " is-stale" : ""}`}
                    lang={target}
                    dir="auto"
                    data-testid="translation-output"
                  >
                    {output}
                  </p>
                ) : (
                  <p className="output-placeholder">Translation will appear here</p>
                )}
                {loading && <span className="sr-only">Translating…</span>}
              </div>
              <div className="pane-footer">
                <div className="pane-tools">
                  <button
                    type="button"
                    className={`tool-btn${speakingId === "target" ? " is-active" : ""}`}
                    onClick={() => speak("target")}
                    disabled={!output || loading || !speechSupported}
                    aria-label={speakingId === "target" ? "Stop listening to translation" : "Listen to translation"}
                    title={speechSupported ? "Listen" : "Text-to-speech isn't supported in this browser"}
                  >
                    {speakingId === "target" ? <Square size={18} aria-hidden="true" /> : <Volume2 size={18} aria-hidden="true" />}
                  </button>
                  <button
                    type="button"
                    className="tool-btn"
                    onClick={downloadOutput}
                    disabled={!output || loading}
                    aria-label="Download translation"
                    title="Download as .txt"
                  >
                    <Download size={18} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className={`tool-btn${currentEntry?.favorite ? " is-starred" : ""}`}
                    onClick={() => currentEntry && toggleFavorite(currentEntry.id)}
                    disabled={!currentEntry || loading}
                    aria-pressed={Boolean(currentEntry?.favorite)}
                    aria-label={currentEntry?.favorite ? "Unstar translation" : "Star translation"}
                    title={currentEntry?.favorite ? "Unstar" : "Star"}
                  >
                    <Star size={18} fill={currentEntry?.favorite ? "currentColor" : "none"} aria-hidden="true" />
                  </button>
                </div>
                <button
                  type="button"
                  className={`btn btn-secondary btn-sm copy-btn${copied ? " is-copied" : ""}`}
                  onClick={() => void copyOutput()}
                  disabled={!output || loading}
                >
                  {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                  {copied ? "Copied!" : "Copy"}
                </button>
              </div>
            </div>
          </div>

          <div className="translator-footer">
            <div className="translator-feedback">
              {error ? (
                <div className="inline-alert" role="alert">
                  <CircleAlert size={18} aria-hidden="true" />
                  <span>{error}</span>
                  <button type="button" className="icon-btn icon-btn-sm" onClick={() => setError("")} aria-label="Dismiss message">
                    <X size={16} aria-hidden="true" />
                  </button>
                </div>
              ) : isStale && !loading ? (
                <span className="hint">The text has changed. Press Translate to update.</span>
              ) : (
                <span className="hint hint-shortcut">
                  Press <kbd>{MOD_KEY}</kbd> + <kbd>Enter</kbd> to translate
                </span>
              )}
            </div>
            <button
              type="button"
              className="btn btn-primary translate-btn"
              onClick={handleTranslate}
              disabled={loading}
            >
              {loading ? <LoaderCircle className="spin" size={18} aria-hidden="true" /> : null}
              {loading ? "Translating…" : "Translate"}
            </button>
          </div>
        </section>

        <HistoryPanel
          entries={history}
          activeId={currentEntry?.id}
          languageName={languageName}
          onSelect={openEntry}
          onToggleFavorite={toggleFavorite}
          onRemove={removeEntry}
          onClear={clearHistory}
        />
      </main>

      <Footer provider={provider} />

      <div className="sr-only" role="status" aria-live="polite">{announcement}</div>
      {toast && <div className="toast" aria-hidden="true">{toast}</div>}
    </div>
  );
}

export default App;
