import { useId } from "react";

/** TranSlateX mark: two overlapping speech bubbles on a gradient tile. */
export function LogoMark({ size = 32 }: { size?: number }) {
  // useId returns ":r0:"-style ids; colons are not safe inside url(#...).
  const gradientId = `tx-gradient-${useId().replace(/:/g, "")}`;
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop stopColor="#6366F1" />
          <stop offset="1" stopColor="#A855F7" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill={`url(#${gradientId})`} />
      <path
        d="M15 12h8.5a2.5 2.5 0 0 1 2.5 2.5v5a2.5 2.5 0 0 1-2.5 2.5H23v3l-3.5-3H15a2.5 2.5 0 0 1-2.5-2.5v-5A2.5 2.5 0 0 1 15 12z"
        fill="#fff"
        fillOpacity=".55"
      />
      <path d="M15.5 19.5h7.5" stroke="#4F46E5" strokeWidth="1.6" strokeLinecap="round" />
      <path
        d="M8.5 7h9a2.5 2.5 0 0 1 2.5 2.5v5a2.5 2.5 0 0 1-2.5 2.5h-5L9 20v-3h-.5A2.5 2.5 0 0 1 6 14.5v-5A2.5 2.5 0 0 1 8.5 7z"
        fill="#fff"
      />
      <path
        d="M10.6 15 13 9.3l2.4 5.7m-3.5-2h2.2"
        fill="none"
        stroke="#4F46E5"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="wordmark">
      TranSlate<span className="wordmark-x">X</span>
    </span>
  );
}
