/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Optional absolute URL of the backend, e.g. https://api.example.com. */
  readonly VITE_API_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
