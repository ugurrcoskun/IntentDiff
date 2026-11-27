'use client';

import React, { useRef } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
} from 'framer-motion';

interface TiltGlassCardProps {
  children: React.ReactNode;
  className?: string;
  intensity?: number;
  glareColor?: string;
}

/**
 * 21st.dev-style interactive 3D perspective Liquid Glass card with spring-damped
 * cursor tilt and live specular optical glare reflection.
 */
export function TiltGlassCard({
  children,
  className = '',
  intensity = 7,
  glareColor = 'rgba(255, 255, 255, 0.14)',
}: TiltGlassCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const mouseX = useMotionValue(0.5);
  const mouseY = useMotionValue(0.5);

  const smoothX = useSpring(mouseX, { stiffness: 220, damping: 24, mass: 0.5 });
  const smoothY = useSpring(mouseY, { stiffness: 220, damping: 24, mass: 0.5 });

  const rotateX = useTransform(smoothY, [0, 1], [intensity, -intensity]);
  const rotateY = useTransform(smoothX, [0, 1], [-intensity, intensity]);

  const glareX = useTransform(smoothX, [0, 1], ['0%', '100%']);
  const glareY = useTransform(smoothY, [0, 1], ['0%', '100%']);
  const glareBg = useMotionTemplate`radial-gradient(380px circle at ${glareX} ${glareY}, ${glareColor}, transparent 68%)`;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    mouseX.set(Math.max(0, Math.min(1, x)));
    mouseY.set(Math.max(0, Math.min(1, y)));
  };

  const handleMouseLeave = () => {
    mouseX.set(0.5);
    mouseY.set(0.5);
  };

  return (
    <div style={{ perspective: 1200 }} className="w-full h-full">
      <motion.div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{
          rotateX,
          rotateY,
          transformStyle: 'preserve-3d',
        }}
        className={`relative transition-shadow duration-300 ${className}`}
      >
        {/* Dynamic specular glare */}
        <motion.div
          aria-hidden="true"
          style={{ background: glareBg }}
          className="pointer-events-none absolute inset-0 rounded-[inherit] z-20 opacity-0 group-hover/tilt:opacity-100 transition-opacity duration-300"
        />
        {children}
      </motion.div>
    </div>
  );
}

interface BorderBeamProps {
  tone?: 'titanium' | 'danger';
  duration?: number;
}

/**
 * 21st.dev Border Beam: subtle, refined specular light comet tracing
 * the rounded border perimeter of a flagship card using CSS mask-composite.
 */
export function BorderBeam({ tone = 'titanium', duration = 10 }: BorderBeamProps) {
  const gradient =
    tone === 'danger'
      ? 'conic-gradient(from 0deg, transparent 0deg, transparent 295deg, rgba(255,69,58,0.85) 335deg, rgba(255,159,10,0.45) 355deg, transparent 360deg)'
      : 'conic-gradient(from 0deg, transparent 0deg, transparent 290deg, rgba(255,255,255,0.75) 332deg, rgba(147,197,253,0.55) 352deg, transparent 360deg)';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 rounded-[inherit] p-[1px] overflow-hidden z-10"
      style={{
        WebkitMask:
          'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
        WebkitMaskComposite: 'xor',
        maskComposite: 'exclude',
      }}
    >
      <div
        className="animate-border-beam absolute top-1/2 left-1/2 w-[200%] aspect-square"
        style={
          {
            background: gradient,
            '--beam-duration': `${duration}s`,
          } as React.CSSProperties
        }
      />
    </div>
  );
}

interface RevealProps {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}

/**
 * Smooth scroll-triggered spring reveal.
 */
export function Reveal({ children, delay = 0, y = 20, className = '' }: RevealProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{
        duration: 0.55,
        delay,
        ease: [0.16, 1, 0.3, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
