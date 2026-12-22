export type Provider = "google" | "mymemory";

export interface Language {
  code: string;
  name: string;
  native_name: string;
}

export interface HealthResponse {
  status: "ok";
  provider: Provider;
  max_text_length: number;
}

export interface TranslationResponse {
  translated_text: string;
  detected_source_language: string | null;
  provider: Provider;
}

/** A saved translation in the local history list. */
export interface HistoryEntry {
  id: string;
  sourceText: string;
  translatedText: string;
  /** The source the user selected; may be "auto". */
  sourceLanguage: string;
  detectedLanguage: string | null;
  targetLanguage: string;
  createdAt: number;
  favorite: boolean;
}
