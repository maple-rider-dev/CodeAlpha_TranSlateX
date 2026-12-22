import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { ApiError, getHealth, getLanguages, translateText } from "./services/translationApi";
import type { Language, TranslationResponse } from "./types";

vi.mock("./services/translationApi", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./services/translationApi")>();
  return {
    ...actual,
    getHealth: vi.fn(),
    getLanguages: vi.fn(),
    translateText: vi.fn(),
  };
});

const languages: Language[] = [
  { code: "en", name: "English", native_name: "English" },
  { code: "fr", name: "French", native_name: "Français" },
  { code: "es", name: "Spanish", native_name: "Español" },
];

const hola: TranslationResponse = {
  translated_text: "Hola, mundo!",
  detected_source_language: "en",
  provider: "mymemory",
};

const sourceBox = () => screen.getByRole("textbox", { name: "Text to translate" });
const translateButton = () => screen.getByRole("button", { name: /^Translat/ });
const output = () => screen.queryByTestId("translation-output");

async function renderReady() {
  render(<App />);
  await screen.findByRole("button", { name: "To: Spanish" });
}

async function typeAndTranslate(text = "Hello, world!") {
  fireEvent.change(sourceBox(), { target: { value: text } });
  fireEvent.click(translateButton());
  await waitFor(() => expect(output()).toHaveTextContent(hola.translated_text));
}

beforeEach(() => {
  localStorage.clear();
  vi.mocked(getLanguages).mockResolvedValue(languages);
  vi.mocked(getHealth).mockResolvedValue({ status: "ok", provider: "mymemory", max_text_length: 5000 });
  vi.mocked(translateText).mockResolvedValue(hola);
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

describe("TranSlateX", () => {
  it("renders the brand and connects to the service", async () => {
    await renderReady();
    expect(screen.getByRole("link", { name: "TranSlateX home" })).toBeInTheDocument();
    expect(screen.getByText("Online · MyMemory")).toBeInTheDocument();
  });

  it("translates with auto-detect and shows the detected language", async () => {
    await renderReady();
    await typeAndTranslate();
    expect(translateText).toHaveBeenCalledWith("Hello, world!", "auto", "es");
    expect(screen.getByText("Detected: English")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "From: English (detected)" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Translation ready.");
  });

  it("shows a friendly message for empty input instead of failing silently", async () => {
    await renderReady();
    fireEvent.click(translateButton());
    expect(await screen.findByRole("alert")).toHaveTextContent("Please enter some text to translate.");
    expect(translateText).not.toHaveBeenCalled();
  });

  it("disables the button and shows a loading state while translating", async () => {
    let resolve!: (value: TranslationResponse) => void;
    vi.mocked(translateText).mockReturnValue(new Promise((r) => { resolve = r; }));
    await renderReady();
    fireEvent.change(sourceBox(), { target: { value: "Hello" } });
    fireEvent.keyDown(sourceBox(), { key: "Enter", ctrlKey: true });

    const button = screen.getByRole("button", { name: "Translating…" });
    expect(button).toBeDisabled();
    expect(screen.getByRole("region", { name: "Translation" })).toHaveAttribute("aria-busy", "true");
    fireEvent.click(button);
    expect(translateText).toHaveBeenCalledTimes(1);

    await act(async () => resolve(hola));
    expect(output()).toHaveTextContent("Hola, mundo!");
    expect(translateButton()).toBeEnabled();
  });

  it("displays API errors and keeps the input", async () => {
    vi.mocked(translateText).mockRejectedValue(new ApiError("The translation provider timed out."));
    await renderReady();
    fireEvent.change(sourceBox(), { target: { value: "Hello" } });
    fireEvent.click(translateButton());
    expect(await screen.findByRole("alert")).toHaveTextContent("The translation provider timed out.");
    expect(sourceBox()).toHaveValue("Hello");

    fireEvent.click(screen.getByRole("button", { name: "Dismiss message" }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows an offline banner with retry when the backend is unreachable", async () => {
    vi.mocked(getLanguages).mockRejectedValueOnce(new ApiError("Can't reach the server"));
    render(<App />);
    expect(await screen.findByText("Can't connect to the TranSlateX server.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await screen.findByRole("button", { name: "To: Spanish" });
    expect(screen.queryByText("Can't connect to the TranSlateX server.")).not.toBeInTheDocument();
  });

  it("copies the translation and shows Copied! feedback", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    await renderReady();
    await typeAndTranslate();
    fireEvent.click(screen.getByRole("button", { name: "Copy" }));

    expect(await screen.findByRole("button", { name: "Copied!" })).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledWith("Hola, mundo!");
  });

  it("swaps languages and texts after an auto-detected translation", async () => {
    await renderReady();
    await typeAndTranslate();
    fireEvent.click(screen.getByRole("button", { name: "Swap languages" }));

    expect(screen.getByRole("button", { name: "From: Spanish" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "To: English" })).toBeInTheDocument();
    expect(sourceBox()).toHaveValue("Hola, mundo!");
    expect(output()).toHaveTextContent("Hello, world!");
    expect(translateText).toHaveBeenCalledTimes(1);
  });

  it("disables swap until the source language is known", async () => {
    await renderReady();
    expect(screen.getByRole("button", { name: "Swap languages" })).toBeDisabled();
  });

  it("clears the input, output and counter", async () => {
    await renderReady();
    await typeAndTranslate();
    expect(screen.getByText(/2 words/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Clear text" }));

    expect(sourceBox()).toHaveValue("");
    expect(output()).not.toBeInTheDocument();
    expect(screen.getByText(/0 words/)).toHaveTextContent("0 / 5,000");
    expect(sourceBox()).toHaveFocus();
  });

  it("searches languages (accent-insensitive) and selects with the keyboard", async () => {
    await renderReady();
    fireEvent.click(screen.getByRole("button", { name: "To: Spanish" }));
    const search = screen.getByRole("combobox", { name: "Search to languages" });
    expect(search).toHaveFocus();

    fireEvent.change(search, { target: { value: "francais" } });
    const listbox = screen.getByRole("listbox");
    expect(within(listbox).getAllByRole("option")).toHaveLength(1);
    fireEvent.keyDown(search, { key: "Enter" });

    expect(screen.getByRole("button", { name: "To: French" })).toHaveFocus();
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("closes the language menu with Escape", async () => {
    await renderReady();
    fireEvent.click(screen.getByRole("button", { name: "From: Detect language" }));
    fireEvent.keyDown(screen.getByRole("combobox"), { key: "Escape" });
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("re-translates automatically when the target language changes", async () => {
    await renderReady();
    await typeAndTranslate();
    vi.mocked(translateText).mockResolvedValue({ ...hola, translated_text: "Bonjour le monde !" });
    fireEvent.click(screen.getByRole("button", { name: "To: Spanish" }));
    fireEvent.click(screen.getByRole("option", { name: /French/ }));

    await waitFor(() => expect(output()).toHaveTextContent("Bonjour le monde !"));
    expect(translateText).toHaveBeenLastCalledWith("Hello, world!", "auto", "fr");
  });

  it("swaps instead of erroring when the source is set to the target language", async () => {
    await renderReady();
    fireEvent.click(screen.getByRole("button", { name: "From: Detect language" }));
    fireEvent.click(screen.getByRole("option", { name: /Spanish/ }));
    expect(screen.getByRole("button", { name: "From: Spanish" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "To: English" })).toBeInTheDocument();
  });

  it("marks the output stale when the text is edited", async () => {
    await renderReady();
    await typeAndTranslate();
    fireEvent.change(sourceBox(), { target: { value: "Hello, world! Again" } });
    expect(output()).toHaveClass("is-stale");
    expect(screen.getByText("The text has changed. Press Translate to update.")).toBeInTheDocument();
  });

  it("speaks the translation in the target language", async () => {
    const speak = vi.fn();
    const cancel = vi.fn();
    Object.defineProperty(window, "speechSynthesis", { configurable: true, value: { speak, cancel } });
    vi.stubGlobal("SpeechSynthesisUtterance", class {
      lang = "";
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(public text: string) {}
    });
    await renderReady();
    await typeAndTranslate();
    fireEvent.click(screen.getByRole("button", { name: "Listen to translation" }));

    expect(speak).toHaveBeenCalledWith(expect.objectContaining({ text: "Hola, mundo!", lang: "es" }));
    expect(screen.getByRole("button", { name: "Stop listening to translation" })).toBeInTheDocument();
  });

  it("saves translations to history and restores them", async () => {
    await renderReady();
    await typeAndTranslate();
    fireEvent.click(screen.getByRole("button", { name: "Star translation" }));
    fireEvent.click(screen.getByRole("button", { name: "Clear text" }));

    fireEvent.click(screen.getByRole("button", { name: /Open translation of “Hello, world!”/ }));
    expect(sourceBox()).toHaveValue("Hello, world!");
    expect(output()).toHaveTextContent("Hola, mundo!");
    expect(localStorage.getItem("translatex-history-v1")).toContain('"favorite":true');
  });

  it("toggles and persists the theme", async () => {
    await renderReady();
    fireEvent.click(screen.getByRole("button", { name: "Switch to dark theme" }));
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    expect(localStorage.getItem("translatex-theme")).toBe("dark");
    await waitFor(() => expect(screen.getByRole("button", { name: "Switch to light theme" })).toBeInTheDocument());
  });
});
