import { useCallback, useEffect, useState } from "react";

// Browsers name a few voices differently from our translation language codes.
const VOICE_ALIASES: Record<string, string> = { no: "nb", tl: "fil" };

interface SpeakOptions {
  id: string;
  text: string;
  lang?: string;
  languageLabel?: string;
  onError: (message: string) => void;
}

export function useSpeech() {
  const supported =
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    typeof window.SpeechSynthesisUtterance === "function";
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const stop = useCallback(() => {
    if (supported) window.speechSynthesis.cancel();
    setSpeakingId(null);
  }, [supported]);

  useEffect(() => () => {
    if (supported) window.speechSynthesis.cancel();
  }, [supported]);

  /** Start speaking, or stop if this same source is already speaking. */
  const toggle = useCallback(({ id, text, lang, languageLabel, onError }: SpeakOptions) => {
    if (!supported) {
      onError("Text-to-speech isn't supported in this browser.");
      return;
    }
    if (speakingId === id) {
      stop();
      return;
    }
    if (!text.trim()) return;

    const synth = window.speechSynthesis;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);

    if (lang) {
      const base = lang.split("-")[0].toLowerCase();
      const voiceLang = VOICE_ALIASES[base] ?? base;
      utterance.lang = VOICE_ALIASES[base] ?? lang;
      const voices = typeof synth.getVoices === "function" ? synth.getVoices() : [];
      // Voices load asynchronously in some browsers; only reject when the list is known.
      if (voices.length) {
        const voice =
          voices.find((v) => v.lang.toLowerCase() === lang.toLowerCase()) ??
          voices.find((v) => v.lang.toLowerCase().split(/[-_]/)[0] === voiceLang);
        if (!voice) {
          onError(`No ${languageLabel ?? lang} voice is installed in this browser.`);
          return;
        }
        utterance.voice = voice;
      }
    }

    utterance.onend = () => setSpeakingId((current) => (current === id ? null : current));
    utterance.onerror = (event) => {
      setSpeakingId((current) => (current === id ? null : current));
      if (event.error !== "canceled" && event.error !== "interrupted") {
        onError("Couldn't play the audio. Please try again.");
      }
    };
    synth.speak(utterance);
    setSpeakingId(id);
  }, [speakingId, stop, supported]);

  return { supported, speakingId, toggle, stop };
}
