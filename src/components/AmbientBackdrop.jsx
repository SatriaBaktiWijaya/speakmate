import LightRays from '@/components/LightRays';

export function AmbientBackdrop({ color = '#7dd3fc', intensity = 0.72, opacity = 0.42 }) {
  return (
    <div className="ambient-backdrop" aria-hidden="true">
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
      <div className="ambient-vignette" />
    </div>
  );
}
