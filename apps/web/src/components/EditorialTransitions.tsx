'use client';

import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';

interface SteppedCurtainProps {
  topBg: string;
  bottomBg: string;
  barColor: string;
}

/**
 * Iconic geometric stepped horizontal bars transition inspired by Awwwards editorial sites:
 * 10 stepped bars taper symmetrically into a funnel as you scroll between light and dark sections.
 */
export function SteppedCurtain({ topBg, bottomBg, barColor }: SteppedCurtainProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });

  const bars = [100, 88, 76, 64, 52, 41, 31, 22, 13, 6];

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="relative w-full overflow-hidden py-0 select-none"
      style={{ backgroundColor: bottomBg }}
    >
      {/* Top seam strip */}
      <div className="w-full h-3" style={{ backgroundColor: topBg }} />

      <div className="flex flex-col items-center gap-[5px] py-1">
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
    [0.05 + index * 0.03, 0.72 + index * 0.02],
    [1, Math.max(0.12, baseWidth / 100)],
  );

  return (
    <motion.div
      style={{
        scaleX,
        width: `${baseWidth}%`,
        backgroundColor: barColor,
      }}
      className="h-[11px] sm:h-[13px] rounded-[2px] origin-center will-change-transform"
    />
  );
}

interface BarcodeMetricColumnProps {
  value: string;
  title: string;
  subtitle: string;
  barHeightPx: number;
  lineCount?: number;
  delay?: number;
}

/**
 * Editorial vertical barcode-line metric chart column:
 * crisp thin vertical white lines rising smoothly into view with staggered timing.
 */
export function BarcodeMetricColumn({
  value,
  title,
  subtitle,
  barHeightPx,
  lineCount = 34,
  delay = 0,
}: BarcodeMetricColumnProps) {
  const lines = Array.from({ length: lineCount }, (_, i) => i);

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.65, delay, ease: [0.16, 1, 0.3, 1] }}
      className="flex flex-col justify-end h-full"
    >
      <div className="mb-4 space-y-1">
        <div className="font-serif text-3xl sm:text-4xl text-white tracking-[-0.02em]">
          {value}
        </div>
        <div className="font-sans text-xs font-medium text-white/90">{title}</div>
        <div className="font-sans text-[11px] text-[#8E8E93]">{subtitle}</div>
      </div>

      {/* Vertical barcode lines */}
      <motion.div
        initial={{ scaleY: 0 }}
        whileInView={{ scaleY: 1 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.85, delay: delay + 0.1, ease: [0.16, 1, 0.3, 1] }}
        style={{ height: barHeightPx }}
        className="w-full origin-bottom flex items-end justify-between gap-[2px]"
      >
        {lines.map((idx) => (
          <span
            key={idx}
            className="w-[1.5px] h-full bg-white/80 rounded-full"
            style={{
              opacity: 0.55 + ((idx % 5) * 0.1),
            }}
          />
        ))}
      </motion.div>
    </motion.div>
  );
}
