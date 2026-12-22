import type { HealthResponse, Language, TranslationResponse } from "../types";

// Empty by default: the Vite dev server proxies /api to the FastAPI backend.
const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");
const REQUEST_TIMEOUT_MS = 30_000;

export class ApiError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
    this.name = "ApiError";
  }
}

function messageForStatus(status: number): string {
  if (status === 429) return "Too many requests right now. Please wait a moment and try again.";
  if (status === 413) return "That text is too long to translate in one go.";
  if (status >= 500) {
    return "The TranSlateX server is unavailable. Make sure the backend is running, then try again.";
  }
  return "Something went wrong. Please try again.";
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    throw new ApiError("You appear to be offline. Check your internet connection and try again.");
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, { ...init, signal: controller.signal });
  } catch {
    throw new ApiError(
      controller.signal.aborted
        ? "The request took too long. Please try again."
        : "Can't reach the TranSlateX server. Make sure the backend is running, then try again.",
    );
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { detail?: unknown } | null;
    // FastAPI returns {"detail": "..."}; anything else (e.g. a proxy error page) gets a generic message.
    const detail = typeof body?.detail === "string" ? body.detail : messageForStatus(response.status);
    throw new ApiError(detail, response.status);
  }

  try {
    return (await response.json()) as T;
  } catch {
    throw new ApiError("Received an unexpected response from the server. Please try again.");
  }
}

export const getLanguages = () => request<Language[]>("/api/languages");

export const getHealth = () => request<HealthResponse>("/api/health");

export const translateText = (text: string, sourceLanguage: string, targetLanguage: string) =>
  request<TranslationResponse>("/api/translate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      text,
      source_language: sourceLanguage,
      target_language: targetLanguage,
    }),
  });
