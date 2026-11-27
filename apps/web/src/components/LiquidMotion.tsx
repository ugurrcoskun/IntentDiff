'use client';

import React, { useEffect, useRef } from 'react';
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
 * Interactive 3D perspective Liquid Glass card with spring-damped cursor tilt
 * and live specular optical glare reflection.
 */
export function TiltGlassCard({
  children,
  className = '',
  intensity = 8,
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
  const glareBg = useMotionTemplate`radial-gradient(360px circle at ${glareX} ${glareY}, ${glareColor}, transparent 68%)`;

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
    <div style={{ perspective: 1200 }} className="w-full">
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

/**
 * 60fps Interactive 3D Wireframe Geometric Prism + Floating Caustic Nodes Canvas.
 * Lightweight, zero WebGL context loss, DPR-aware, mouse-reactive.
 */
export function CausticMeshCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let animId = 0;
    let width = 0;
    let height = 0;
    let pointerX = 0;
    let pointerY = 0;

    // Golden ratio icosahedron vertices in 3D space
    const phi = (1 + Math.sqrt(5)) / 2;
    const rawVerts: Array<[number, number, number]> = [
      [-1, phi, 0],
      [1, phi, 0],
      [-1, -phi, 0],
      [1, -phi, 0],
      [0, -1, phi],
      [0, 1, phi],
      [0, -1, -phi],
      [0, 1, -phi],
      [phi, 0, -1],
      [phi, 0, 1],
      [-phi, 0, -1],
      [-phi, 0, 1],
    ];

    const edges: Array<[number, number]> = [];
    for (let i = 0; i < rawVerts.length; i++) {
      for (let j = i + 1; j < rawVerts.length; j++) {
        const dx = rawVerts[i][0] - rawVerts[j][0];
        const dy = rawVerts[i][1] - rawVerts[j][1];
        const dz = rawVerts[i][2] - rawVerts[j][2];
        const d = Math.hypot(dx, dy, dz);
        if (d < 2.15) edges.push([i, j]);
      }
    }

    // Floating depth particles
    const particles = Array.from({ length: 34 }, (_, idx) => ({
      x: Math.cos(idx * 2.1) * 3.2,
      y: Math.sin(idx * 1.7) * 2.4,
      z: ((idx % 9) - 4) * 0.55,
      r: 1.2 + (idx % 3) * 0.7,
      speed: 0.2 + (idx % 5) * 0.08,
      emerald: idx % 2 === 0,
    }));

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const onPointerMove = (e: PointerEvent) => {
      pointerX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 0.6;
      pointerY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 0.6;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    let t = 0;

    const project = (
      x: number,
      y: number,
      z: number,
      rx: number,
      ry: number,
      scale: number,
      cx: number,
      cy: number,
    ) => {
      // Rotate Y
      const x1 = x * Math.cos(ry) - z * Math.sin(ry);
      const z1 = x * Math.sin(ry) + z * Math.cos(ry);
      // Rotate X
      const y2 = y * Math.cos(rx) - z1 * Math.sin(rx);
      const z2 = y * Math.sin(rx) + z1 * Math.cos(rx);
      const fov = 5.4;
      const depth = fov / (fov + z2);
      return {
        sx: cx + x1 * scale * depth,
        sy: cy + y2 * scale * depth,
        depth,
        z: z2,
      };
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      const cx = width * 0.74;
      const cy = height * 0.44;
      const scale = Math.min(width, height) * 0.19;

      const rx = t * 0.24 + pointerY * 0.85;
      const ry = t * 0.34 + pointerX * 0.85;

      // Outer Wireframe 3D Icosahedron
      const projected = rawVerts.map(([x, y, z]) =>
        project(x, y, z, rx, ry, scale, cx, cy),
      );

      for (const [i, j] of edges) {
        const a = projected[i];
        const b = projected[j];
        const avgDepth = (a.depth + b.depth) * 0.5;
        const alpha = Math.max(0.05, Math.min(0.32, (avgDepth - 0.55) * 0.42));

        const grad = ctx.createLinearGradient(a.sx, a.sy, b.sx, b.sy);
        grad.addColorStop(0, `rgba(52, 211, 153, ${alpha})`);
        grad.addColorStop(1, `rgba(56, 189, 248, ${alpha * 0.9})`);

        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);
        ctx.stroke();
      }

      // Inner counter-rotating 3D core
      const innerProjected = rawVerts.map(([x, y, z]) =>
        project(x * 0.56, y * 0.56, z * 0.56, -rx * 1.25, -ry * 1.1, scale, cx, cy),
      );

      for (const [i, j] of edges) {
        const a = innerProjected[i];
        const b = innerProjected[j];
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);
        ctx.stroke();
      }

      // Specular vertex nodes
      for (const p of projected) {
        const alpha = Math.max(0.18, Math.min(0.75, p.depth * 0.55));
        ctx.fillStyle = `rgba(167, 243, 208, ${alpha})`;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, 2.2 * p.depth, 0, Math.PI * 2);
        ctx.fill();
      }

      // Floating caustic dust
      for (const pt of particles) {
        const px = pt.x + Math.sin(t * pt.speed + pt.z) * 0.28;
        const py = pt.y + Math.cos(t * pt.speed + pt.x) * 0.24;
        const proj = project(px, py, pt.z, rx * 0.35, ry * 0.35, scale, width * 0.52, height * 0.48);
        const alpha = Math.max(0.06, Math.min(0.4, proj.depth * 0.25));
        ctx.fillStyle = pt.emerald
          ? `rgba(52, 211, 153, ${alpha})`
          : `rgba(56, 189, 248, ${alpha})`;
        ctx.beginPath();
        ctx.arc(proj.sx, proj.sy, pt.r * proj.depth, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReducedMotion) {
        t += 0.008;
        animId = window.requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 w-full h-full z-0 opacity-85"
    />
  );
}
