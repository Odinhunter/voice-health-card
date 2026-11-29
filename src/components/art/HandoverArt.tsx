/**
 * The product in one picture: a phone passing between a doctor's voice and a
 * family. Drawn in the app's tokens so it follows the palette.
 */
export function HandoverArt({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 320 220" role="img" aria-label="A phone hears the doctor and shows the family's health card">
      {/* soft ground */}
      <ellipse cx="160" cy="204" rx="132" ry="10" fill="var(--c-surface-2)" />
      {/* voice arcs from the left */}
      <g fill="none" stroke="var(--c-brand)" strokeLinecap="round" strokeWidth="5">
        <path d="M84 92a28 28 0 0 1 0 40" opacity="0.9" />
        <path d="M66 78a50 50 0 0 1 0 68" opacity="0.55" />
        <path d="M48 64a72 72 0 0 1 0 96" opacity="0.25" />
      </g>
      {/* phone */}
      <rect x="104" y="18" width="112" height="188" rx="24" fill="var(--c-ink)" />
      <g>
        <rect x="112" y="28" width="96" height="168" rx="16" fill="var(--c-bg)" />
        <path d="M112 44a16 16 0 0 1 16-16h64a16 16 0 0 1 16 16v24h-96z" fill="var(--c-brand-soft)" />
        <circle cx="132" cy="48" r="9" fill="var(--tone-0)" />
        <circle cx="156" cy="48" r="9" fill="var(--tone-1)" />
        <circle cx="180" cy="48" r="9" fill="var(--tone-2)" />
        <rect x="122" y="80" width="76" height="34" rx="8" fill="var(--c-surface)" />
        <rect x="130" y="89" width="40" height="6" rx="3" fill="var(--c-ink-3)" />
        <rect x="130" y="100" width="56" height="6" rx="3" fill="var(--c-line-strong)" />
        <circle cx="160" cy="150" r="22" fill="var(--c-brand)" />
        <rect x="155" y="138" width="10" height="17" rx="5" fill="var(--c-on-brand)" />
        <path d="M150 150a10 10 0 0 0 20 0M160 160v5" fill="none" stroke="var(--c-on-brand)" strokeWidth="2.5" strokeLinecap="round" />
      </g>
      {/* health card to the right */}
      <g transform="translate(232 76) rotate(6)">
        <rect width="64" height="84" rx="10" fill="var(--c-bg)" stroke="var(--c-line-strong)" strokeWidth="2" />
        <rect x="10" y="12" width="28" height="6" rx="3" fill="var(--c-brand)" />
        <rect x="10" y="26" width="44" height="5" rx="2.5" fill="var(--c-line-strong)" />
        <rect x="10" y="37" width="36" height="5" rx="2.5" fill="var(--c-line-strong)" />
        <path d="M12 60l7 7 13-14" fill="none" stroke="var(--c-ok)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}
