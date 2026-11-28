'use client';

import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';

interface ScrollExpandMediaProps {
  title: string;
  subtitle?: string;
  badge?: string;
  compact?: boolean;
  initialWidthPct?: number;
  textBlend?: boolean;
  mediaContent: React.ReactNode;
  children?: React.ReactNode;
}

/**
 * Smooth, non-scroll-trapping 21st.dev ScrollExpandMedia component.
 * Uses Framer Motion useScroll + useTransform so scrolling works effortlessly
 * on MacBook trackpads and mobile while smoothly expanding the center media card
 * and parting the left/right display titles horizontally.
 */
export function ScrollExpandMedia({
  title,
  subtitle,
  badge,
  compact = false,
  initialWidthPct,
  textBlend = false,
  mediaContent,
  children,
}: ScrollExpandMediaProps) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'center center'],
  });

  const startW = initialWidthPct ?? (compact ? 92 : 60);
  const widthPct = useTransform(scrollYProgress, [0.05, 0.85], [startW, 100]);
  const scale = useTransform(scrollYProgress, [0.05, 0.85], [compact ? 0.97 : 0.92, 1]);
  const radius = useTransform(scrollYProgress, [0.05, 0.85], [30, 24]);
  const leftTextX = useTransform(scrollYProgress, [0.05, 0.85], [0, compact ? -22 : -56]);
  const rightTextX = useTransform(scrollYProgress, [0.05, 0.85], [0, compact ? 22 : 56]);
  const contentOpacity = useTransform(scrollYProgress, [0.25, 0.8], [0.75, 1]);

  const words = title.trim().split(' ');
  const firstWord = words[0] ?? '';
  const restOfTitle = words.slice(1).join(' ');

  return (
    <div ref={sectionRef} className="relative w-full overflow-x-clip">
      <div
        className={`max-w-6xl mx-auto px-4 sm:px-6 ${
          compact ? 'py-4 sm:py-6' : 'py-16 sm:py-24'
        }`}
      >
        {/* Parting Split Title Header */}
        <div
          className={`flex flex-col items-center text-center mb-6 sm:mb-8 ${
            textBlend ? 'mix-blend-difference' : ''
          }`}
        >
          {badge && (
            <span className="font-mono text-xs uppercase tracking-[0.14em] px-4 py-1.5 rounded-full bg-white/[0.07] border border-white/12 text-[#D3CFF4] mb-3.5">
              {badge}
            </span>
          )}

          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
            <motion.h2
              style={{ x: leftTextX }}
              className={`font-serif tracking-[-0.025em] text-white ${
                compact
                  ? 'text-4xl sm:text-5xl lg:text-6xl'
                  : 'text-5xl sm:text-7xl lg:text-8xl'
              }`}
            >
              {firstWord}
            </motion.h2>
            {restOfTitle && (
              <motion.h2
                style={{ x: rightTextX }}
                className={`font-serif italic font-normal tracking-[-0.025em] text-[#D3CFF4] ${
                  compact
                    ? 'text-4xl sm:text-5xl lg:text-6xl'
                    : 'text-5xl sm:text-7xl lg:text-8xl'
                }`}
              >
                {restOfTitle}
              </motion.h2>
            )}
          </div>

          {subtitle && (
            <p className="font-sans text-sm sm:text-base text-[#C7C7CC] mt-3 max-w-2xl leading-relaxed">
              {subtitle}
            </p>
          )}
        </div>

        {/* Smoothly Expanding Center Media Container */}
        <div className="flex justify-center">
          <motion.div
            style={{
              width: useTransform(widthPct, (v) => `${v}%`),
              scale,
              borderRadius: radius,
            }}
            className="overflow-hidden border border-white/15 bg-[#0C0C10]/90 shadow-[0_32px_90px_-24px_rgba(0,0,0,0.85)] will-change-transform"
          >
            {mediaContent}
          </motion.div>
        </div>

        {children && (
          <motion.div style={{ opacity: contentOpacity }} className="mt-8">
            {children}
          </motion.div>
        )}
      </div>
    </div>
  );
}

export default ScrollExpandMedia;
