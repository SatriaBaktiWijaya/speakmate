import { useEffect, useState } from 'react';
import LightRays from '@/components/LightRays';

function getUseCssBackdrop() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(max-width: 768px), (pointer: coarse), (prefers-reduced-motion: reduce)').matches;
}

export function AmbientBackdrop({ color = '#7dd3fc', intensity = 0.72, opacity = 0.42 }) {
  const [useCssOnly, setUseCssOnly] = useState(getUseCssBackdrop);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(max-width: 768px), (pointer: coarse), (prefers-reduced-motion: reduce)');
    const onChange = (e) => setUseCssOnly(e.matches);
    setUseCssOnly(mq.matches);
    if (mq.addEventListener) {
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
    mq.addListener(onChange);
    return () => mq.removeListener(onChange);
  }, []);

  return (
    <div className="ambient-backdrop" aria-hidden="true">
      {useCssOnly ? (
        <div
          className="ambient-css-rays"
          style={{
            '--ray-color': color,
            '--ray-opacity': Math.min(0.85, opacity * intensity * 1.35),
          }}
        />
      ) : (
        <LightRays
          raysOrigin="top-center"
          raysColor={color}
          raysSpeed={0.65}
          lightSpread={0.8}
          rayLength={2.2}
          rayDensity={0.85}
          raySharpness={0.28}
          glow={0.5}
          haze={0.35}
          atmosphere={0.9}
          intensity={intensity}
          fadeDistance={1.15}
          saturation={0.85}
          followMouse={true}
          mouseInfluence={0.07}
          cursorShadow={false}
          clickPulse={false}
          opacity={opacity}
          maxDevicePixelRatio={1.5}
        />
      )}
      <div className="ambient-vignette" />
    </div>
  );
}
