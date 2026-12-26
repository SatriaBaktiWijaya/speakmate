export function BrandMark({ size = 22, iconOnly = false, className = '' }) {
  return (
    <span className={`brand-lockup ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        className="brand-svg"
        aria-hidden="true"
      >
        <path
          d="M12 3.5a8.5 8.5 0 1 1-7.2 13"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <circle cx="12" cy="12" r="2.6" fill="currentColor" />
      </svg>

      {!iconOnly && <span className="brand-wordmark">SpeakMate</span>}
    </span>
  );
}
