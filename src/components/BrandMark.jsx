import { useId } from 'react';

export function BrandMark({
  size = 26,
  iconOnly = false,
  showBadge = false,
  className = '',
}) {
  const uid = useId().replace(/:/g, '');
  const bgId = `sm-bg-${uid}`;
  const ringId = `sm-ring-${uid}`;

  return (
    <span className={`brand-lockup ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        className="brand-svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={bgId} x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1b1e29" />
            <stop offset="100%" stopColor="#07080c" />
          </linearGradient>
          <linearGradient id={ringId} x1="12" y1="10" x2="52" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="var(--mentor-accent, #7dd3fc)" />
            <stop offset="55%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="var(--mentor-accent, #c084fc)" />
          </linearGradient>
        </defs>
        <rect
          x="2"
          y="2"
          width="60"
          height="60"
          rx="16"
          fill={`url(#${bgId})`}
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="2"
        />
        <circle
          cx="32"
          cy="32"
          r="20"
          stroke={`url(#${ringId})`}
          strokeWidth="2.4"
          strokeOpacity="0.9"
        />
        <rect x="21" y="26" width="4.2" height="12" rx="2.1" fill="#ffffff" fillOpacity="0.82" />
        <rect x="29.9" y="19" width="4.2" height="26" rx="2.1" fill={`url(#${ringId})`} />
        <rect x="38.8" y="24" width="4.2" height="16" rx="2.1" fill="#ffffff" fillOpacity="0.82" />
      </svg>

      {!iconOnly && (
        <span className="brand-wordmark">
          <span className="wm-speak">Speak</span>
          <span className="wm-mate">Mate</span>
        </span>
      )}

      {showBadge && <span className="brand-beta-pill">LIVE</span>}
    </span>
  );
}
