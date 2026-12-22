import { Moon, Sun } from "lucide-react";
import type { Theme } from "../hooks/useTheme";
import type { Provider } from "../types";
import { LogoMark, Wordmark } from "./Logo";

export type ServiceStatus = "connecting" | "online" | "offline";

interface HeaderProps {
  theme: Theme;
  onToggleTheme: () => void;
  status: ServiceStatus;
  provider: Provider | null;
}

const PROVIDER_LABEL: Record<Provider, string> = {
  mymemory: "MyMemory",
  google: "Google Cloud",
};

export function Header({ theme, onToggleTheme, status, provider }: HeaderProps) {
  const statusLabel =
    status === "online"
      ? `Online${provider ? ` · ${PROVIDER_LABEL[provider]}` : ""}`
      : status === "offline"
        ? "Server offline"
        : "Connecting…";
  const nextTheme = theme === "dark" ? "light" : "dark";

  return (
    <header className="site-header">
      <div className="container header-inner">
        <a className="brand" href="/" aria-label="TranSlateX home">
          <LogoMark />
          <Wordmark />
        </a>
        <div className="header-actions">
          <span className={`status-pill status-${status}`} title={`Translation service: ${statusLabel}`}>
            <span className="status-dot" aria-hidden="true" />
            <span className="status-text">{statusLabel}</span>
          </span>
          <button
            type="button"
            className="icon-btn"
            onClick={onToggleTheme}
            aria-label={`Switch to ${nextTheme} theme`}
            title={`Switch to ${nextTheme} theme`}
          >
            {theme === "dark" ? <Sun size={20} aria-hidden="true" /> : <Moon size={20} aria-hidden="true" />}
          </button>
        </div>
      </div>
    </header>
  );
}
