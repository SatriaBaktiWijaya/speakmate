import { motion } from 'motion/react';

const PILL_SPRING = { type: 'spring', stiffness: 520, damping: 38, mass: 0.7 };

export function SegmentedControl({ options, value, onChange, layoutId, ariaLabel, className = '' }) {
  return (
    <div className={`lang-switch ${className}`} role="group" aria-label={ariaLabel}>
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={String(opt.value)}
            type="button"
            className={`lang-btn ${active ? 'active' : ''}`}
            onClick={() => onChange(opt.value)}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                className="seg-indicator"
                transition={PILL_SPRING}
                aria-hidden="true"
              />
            )}
            <span className="seg-label">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
