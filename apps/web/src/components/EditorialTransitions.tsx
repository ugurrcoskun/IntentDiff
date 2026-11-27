'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion, useInView, useScroll, useTransform } from 'framer-motion';

interface SteppedCurtainProps {
  topBg: string;
  bottomBg: string;
  barColor: string;
}

/**
 * Full-bleed geometric stepped horizontal bars curtain transition (video 00:14–00:16 & 00:35–00:36).
 * 12 horizontal bars taper smoothly into a crisp symmetrical funnel as you scroll.
 */
export function SteppedCurtain({ topBg, bottomBg, barColor }: SteppedCurtainProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });

  const bars = [100, 92, 84, 75, 65, 55, 45, 36, 27, 19, 11, 5];

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="relative w-full overflow-hidden select-none"
      style={{ backgroundColor: bottomBg }}
    >
      <div className="w-full h-4" style={{ backgroundColor: topBg }} />

      <div className="flex flex-col items-center gap-[6px] py-1.5">
        {bars.map((baseWidth, idx) => (
          <SteppedBar
            key={idx}
            index={idx}
            baseWidth={baseWidth}
            barColor={barColor}
            progress={scrollYProgress}
          />
        ))}
      </div>
    </div>
  );
}

function SteppedBar({
  index,
  baseWidth,
  barColor,
  progress,
}: {
  index: number;
  baseWidth: number;
  barColor: string;
  progress: ReturnType<typeof useScroll>['scrollYProgress'];
}) {
  const scaleX = useTransform(
    progress,
    [0.04 + index * 0.025, 0.72 + index * 0.018],
    [1, Math.max(0.14, baseWidth / 100)],
  );

  return (
    <motion.div
      style={{
        scaleX,
        width: `${baseWidth}%`,
        backgroundColor: barColor,
      }}
      className="h-[13px] sm:h-[16px] rounded-[2px] origin-center will-change-transform"
    />
  );
}

interface CountUpNumberProps {
  target: number;
  suffix?: string;
  prefix?: string;
  durationMs?: number;
}

/**
 * Smooth viewport-triggered editorial numeric count-up (inspired by video 00:31–00:34).
 */
export function CountUpNumber({
  target,
  suffix = '',
  prefix = '',
  durationMs = 1100,
}: CountUpNumberProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!inView) return;
    let rafId = 0;
    const start = performance.now();

    const step = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(eased * target));
      if (t < 1) {
        rafId = window.requestAnimationFrame(step);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [inView, target, durationMs]);

  return (
    <span ref={ref} className="tabular-nums">
      {prefix}
      {value}
      {suffix}
    </span>
  );
}

interface BarcodeMetricColumnProps {
  numericTarget?: number;
  suffix?: string;
  staticValue?: string;
  title: string;
  subtitle: string;
  barHeightPx: number;
  lineCount?: number;
  delay?: number;
}

/**
 * Editorial vertical barcode-line metric chart column (video 00:31–00:34):
 * crisp thin vertical white lines sweeping smoothly upward with animated count-up.
 */
export function BarcodeMetricColumn({
  numericTarget,
  suffix = '',
  staticValue,
  title,
  subtitle,
  barHeightPx,
  lineCount = 36,
  delay = 0,
}: BarcodeMetricColumnProps) {
  const lines = Array.from({ length: lineCount }, (_, i) => i);

  return (
    <motion.div
      initial={{ opacity: 0, y: 26 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.65, delay, ease: [0.16, 1, 0.3, 1] }}
      className="flex flex-col justify-end h-full"
    >
      <div className="mb-4 space-y-1">
        <div className="font-serif text-3xl sm:text-[42px] leading-none text-white tracking-[-0.025em]">
          {numericTarget !== undefined ? (
            <CountUpNumber target={numericTarget} suffix={suffix} />
          ) : (
            staticValue
          )}
        </div>
        <div className="font-sans text-[13px] font-medium text-white/95 pt-1">{title}</div>
        <div className="font-sans text-xs text-[#8E8E93]">{subtitle}</div>
      </div>

      {/* Vertical barcode lines rising with subtle left-to-right staggered sweep */}
      <div
        style={{ height: barHeightPx }}
        className="w-full flex items-end justify-between gap-[2px]"
      >
        {lines.map((idx) => (
          <motion.span
            key={idx}
            initial={{ scaleY: 0, opacity: 0.2 }}
            whileInView={{ scaleY: 1, opacity: 0.6 + (idx % 4) * 0.1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{
              duration: 0.55,
              delay: delay + idx * 0.012,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="w-[1.5px] h-full bg-white rounded-full origin-bottom"
          />
        ))}
      </div>
    </motion.div>
  );
}
