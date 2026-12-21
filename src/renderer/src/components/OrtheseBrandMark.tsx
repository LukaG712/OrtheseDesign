export function OrtheseBrandMark({ size = 22, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className ? `orthese-brand-mark ${className}` : 'orthese-brand-mark'}
    >
      <g transform="rotate(-8 12 12)">
        <rect
          x="3"
          y="3"
          width="18"
          height="18"
          rx="5.5"
          fill="rgba(255, 255, 255, 0.05)"
          stroke="currentColor"
          strokeOpacity="0.48"
          strokeWidth="1.35"
        />
        <ellipse
          cx="12"
          cy="12"
          rx="7"
          ry="2.75"
          transform="rotate(42 12 12)"
          stroke="#e4e6eb"
          strokeWidth="1.6"
        />
        <ellipse
          cx="12"
          cy="12"
          rx="7"
          ry="2.75"
          transform="rotate(-42 12 12)"
          stroke="#9ca3af"
          strokeWidth="1.6"
        />
        <circle cx="12" cy="12" r="1.75" fill="#f7f8f8" />
      </g>
    </svg>
  )
}

export function OrtheseHeroEmblem() {
  return (
    <div className="orthese-hero-emblem" aria-hidden="true">
      <svg viewBox="0 0 180 180" fill="none" className="orthese-hero-emblem-svg">
        <defs>
          <radialGradient id="orthese-hero-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#9ca3af" stopOpacity="0.24" />
            <stop offset="70%" stopColor="#9ca3af" stopOpacity="0.05" />
            <stop offset="100%" stopColor="#9ca3af" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="90" cy="90" r="82" fill="url(#orthese-hero-glow)" />
        <circle cx="90" cy="90" r="78" stroke="currentColor" strokeOpacity="0.14" strokeWidth="1" />
        <circle cx="90" cy="90" r="58" stroke="#e4e6eb" strokeOpacity="0.24" strokeWidth="1" strokeDasharray="4 4" />
        <g transform="rotate(-8 90 90)">
          <rect
            x="52"
            y="52"
            width="76"
            height="76"
            rx="22"
            fill="rgba(255, 255, 255, 0.05)"
            stroke="#e4e6eb"
            strokeOpacity="0.58"
            strokeWidth="1.6"
          />
          <ellipse
            cx="90"
            cy="90"
            rx="30"
            ry="11.5"
            transform="rotate(42 90 90)"
            stroke="#e4e6eb"
            strokeWidth="2.1"
          />
          <ellipse
            cx="90"
            cy="90"
            rx="30"
            ry="11.5"
            transform="rotate(-42 90 90)"
            stroke="#9ca3af"
            strokeWidth="2.1"
          />
          <circle cx="90" cy="90" r="5.5" fill="#f7f8f8" />
        </g>
        <circle cx="151" cy="40" r="2.5" fill="#e4e6eb" fillOpacity="0.7" />
        <circle cx="30" cy="138" r="2" fill="#9ca3af" fillOpacity="0.5" />
      </svg>
    </div>
  )
}

export function OrtheseEmptyEmblem() {
  return (
    <div className="orthese-empty-emblem" aria-hidden="true">
      <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
        <g transform="rotate(-8 24 24)">
          <rect
            x="7"
            y="7"
            width="34"
            height="34"
            rx="10"
            fill="rgba(255, 255, 255, 0.04)"
            stroke="currentColor"
            strokeOpacity="0.32"
            strokeWidth="1.4"
          />
          <ellipse
            cx="24"
            cy="24"
            rx="13"
            ry="5"
            transform="rotate(42 24 24)"
            stroke="#e4e6eb"
            strokeOpacity="0.72"
            strokeWidth="1.5"
          />
          <ellipse
            cx="24"
            cy="24"
            rx="13"
            ry="5"
            transform="rotate(-42 24 24)"
            stroke="#9ca3af"
            strokeOpacity="0.72"
            strokeWidth="1.5"
          />
          <circle cx="24" cy="24" r="2.6" fill="#f7f8f8" fillOpacity="0.88" />
        </g>
      </svg>
    </div>
  )
}
