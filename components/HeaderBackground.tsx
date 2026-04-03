"use client";

import { useRef, useMemo } from "react";
import { useCanvasCursor } from "@/hooks/use-canvas-cursor";

/** Shared particle background – used by project and engagement headers */
function ParticleBackground({ color }: { color: string }) {
  const particles = useMemo(
    () =>
      Array.from({ length: 50 }, (_, i) => ({
        id: i,
        size: Math.random() * 4 + 2,
        x: Math.random() * 100,
        y: Math.random() * 100,
        duration: Math.random() * 20 + 15,
        delay: Math.random() * 5,
      })),
    []
  );

  const hexToRgba = (hex: string, alpha: number) => {
    const cleanHex = hex.replace("#", "");
    const r =
      cleanHex.length === 3 ? parseInt(cleanHex[0] + cleanHex[0], 16) : parseInt(cleanHex.slice(0, 2), 16);
    const g =
      cleanHex.length === 3 ? parseInt(cleanHex[1] + cleanHex[1], 16) : parseInt(cleanHex.slice(2, 4), 16);
    const b =
      cleanHex.length === 3 ? parseInt(cleanHex[2] + cleanHex[2], 16) : parseInt(cleanHex.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  };

  const particleColor = color && color !== "#000000" ? color : "#DB4446";

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {particles.map((particle) => (
        <div
          key={particle.id}
          className="absolute rounded-full animate-float"
          style={{
            left: `${particle.x}%`,
            top: `${particle.y}%`,
            width: `${particle.size}px`,
            height: `${particle.size}px`,
            backgroundColor: hexToRgba(particleColor, 0.3),
            animation: `float ${particle.duration}s ease-in-out infinite`,
            animationDelay: `${particle.delay}s`,
          }}
        />
      ))}
    </div>
  );
}

export type HeaderBackgroundProps = {
  /** CSS gradient string (e.g. from getGradientBackground()) */
  gradientBg: string;
  /** Hex color for particles (dominant color or #DB4446) */
  particleColor: string;
  /** HSL color for cursor trail (e.g. hsla(0, 50%, 50%, 0.28)) */
  cursorColor: string;
  children: React.ReactNode;
  /** Extra class for the wrapper (e.g. min-h-[180px]) */
  className?: string;
  /** When true, disables the cursor trail animation */
  disableCursorEffect?: boolean;
};

/**
 * Single shared header background: gradient, cursor trail canvas, noise, particles.
 * Use this in both ProjectHeaderCard and EngagementHeader so the cursor effect
 * and visuals behave identically.
 */
export function HeaderBackground({
  gradientBg,
  particleColor,
  cursorColor,
  children,
  className,
  disableCursorEffect = true,
}: HeaderBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useCanvasCursor(canvasRef, containerRef, {
    trails: 15,
    size: 40,
    color: cursorColor,
    enabled: !disableCursorEffect,
  });

  return (
    <div
      ref={containerRef}
      className={`relative w-full animate-scale-in overflow-hidden max-h-[300px] ${className ?? ""}`.trim()}
      style={{ background: gradientBg } as React.CSSProperties}
    >
      {!disableCursorEffect && (
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full pointer-events-none z-20"
          aria-hidden
        />
      )}
      {/* Noise Texture Overlay */}
      <div className="noise-overlay" />
      {/* Particle Background */}
      <ParticleBackground color={particleColor} />
      {children}
    </div>
  );
}
