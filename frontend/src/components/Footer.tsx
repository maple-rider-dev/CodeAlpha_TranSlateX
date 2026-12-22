import type { Provider } from "../types";
import { LogoMark } from "./Logo";

export function Footer({ provider }: { provider: Provider | null }) {
  const poweredBy =
    provider === "google" ? (
      <a href="https://cloud.google.com/translate" target="_blank" rel="noreferrer">Google Cloud Translation</a>
    ) : (
      <a href="https://mymemory.translated.net/" target="_blank" rel="noreferrer">MyMemory</a>
    );

  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <span className="footer-brand">
          <LogoMark size={20} />
          <span>© {new Date().getFullYear()} TranSlateX</span>
        </span>
        <span className="footer-meta">Translations powered by {poweredBy}. History stays on this device.</span>
      </div>
    </footer>
  );
}
