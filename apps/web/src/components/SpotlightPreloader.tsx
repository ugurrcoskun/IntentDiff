'use client';

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useLocale } from '@/lib/i18n';

interface SpotlightPreloaderProps {
  forceOpen?: boolean;
  onFinish?: () => void;
}

/**
 * Noir Spotlight Preloader inspired directly by frames 00:00–00:05:
 * Two looming shadowy predators sweep warm volumetric spotlights across a lone
 * user signing at a desk while an editorial italic serif counter climbs 1% -> 100%,
 * symbolizing blind-signing threats watching in the dark before IntentDiff illuminates the screen.
 */
export function SpotlightPreloader({
  forceOpen = false,
  onFinish,
}: SpotlightPreloaderProps) {
  const { locale } = useLocale();
  const isTr = locale === 'tr';
  const [visible, setVisible] = useState(true);
  const [percent, setPercent] = useState(1);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced && !forceOpen) {
      setVisible(false);
      return;
    }
    setVisible(true);
    setPercent(1);
  }, [forceOpen]);

  useEffect(() => {
    if (!visible) return;

    const durationMs = 2350;
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / durationMs);
      // Cinematic eased progress curve (slow suspense at start, fast surge to 99%, snap to 100%)
      const eased = t < 0.7 ? Math.pow(t / 0.7, 1.35) * 88 : 88 + ((t - 0.7) / 0.3) * 12;
      const nextVal = Math.max(1, Math.min(100, Math.round(eased)));
      setPercent(nextVal);

      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        window.setTimeout(() => {
          setVisible(false);
          onFinish?.();
        }, 260);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [visible, onFinish]);

  const handleSkip = () => {
    setVisible(false);
    onFinish?.();
  };

  // Sweep stage intensity based on percent (matches 00:01 -> 00:04 progression)
  const rightBeamOpacity = percent > 4 ? 1 : 0.35;
  const leftBeamOpacity = percent > 26 ? 1 : 0;
  const predatorsOpacity = percent > 24 ? Math.min(1, (percent - 24) / 30) : 0;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, filter: 'brightness(1.45)' }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-[100] bg-[#180704] overflow-hidden flex items-center justify-center select-none"
        >
          {/* Warm noir ambient radial glow */}
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 80% 60% at 50% 62%, rgba(212, 82, 42, 0.24) 0%, rgba(40, 10, 5, 0.88) 65%, #120402 100%)',
            }}
          />

          {/* Noir Film Grain */}
          <div
            aria-hidden="true"
            className="absolute inset-0 opacity-[0.09] pointer-events-none"
            style={{
              backgroundImage:
                "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
            }}
          />

          {/* Top Bar: Subtle Story Label + Skip */}
          <div className="absolute top-6 inset-x-6 sm:inset-x-10 z-20 flex items-center justify-between font-mono text-xs text-[#F5C6B4]/75">
            <span className="uppercase tracking-[0.16em]">
              {isTr
                ? 'Kör İmzalama Riski · Baytlar Taranıyor'
                : 'Blind Signing Exposure · Scanning Bytes'}
            </span>
            <button
              type="button"
              onClick={handleSkip}
              className="px-3.5 py-1.5 rounded-full border border-[#F5C6B4]/25 bg-black/30 hover:bg-black/55 text-[#F5C6B4] cursor-pointer transition-colors"
            >
              {isTr ? 'İntroyu Geç' : 'Skip Intro'}
            </button>
          </div>

          {/* Cinematic SVG Stage: Looming Predators, Sweeping Spotlights, Lone Signer at Desk */}
          <svg
            viewBox="0 0 1200 680"
            className="relative z-10 w-full h-full max-w-6xl object-contain"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="beam-right" x1="1" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFE9DF" stopOpacity="0.95" />
                <stop offset="45%" stopColor="#F48B68" stopOpacity="0.46" />
                <stop offset="100%" stopColor="#D4502B" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="beam-left" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FFE9DF" stopOpacity="0.92" />
                <stop offset="45%" stopColor="#F48B68" stopOpacity="0.44" />
                <stop offset="100%" stopColor="#D4502B" stopOpacity="0" />
              </linearGradient>
              <radialGradient id="floor-glow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#F6A285" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#180704" stopOpacity="0" />
              </radialGradient>
              <filter id="eye-glow" x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Left Looming Shadowy Predator Silhouette + Glowing Eyes */}
            <motion.g
              initial={{ opacity: 0, y: 24 }}
              animate={{
                opacity: predatorsOpacity,
                y: percent > 70 ? -8 : 0,
              }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
            >
              <path
                d="M 110 520 C 110 260, 145 95, 295 85 C 430 78, 470 220, 455 520 Z"
                fill="#0D0302"
                fillOpacity="0.88"
              />
              {/* Left Predator Eyes */}
              <g filter="url(#eye-glow)">
                <path d="M 215 198 Q 252 216 286 205 Q 252 228 215 198 Z" fill="#FFF4EE" />
                <path d="M 366 196 Q 332 215 298 205 Q 332 226 366 196 Z" fill="#FFF4EE" />
              </g>
            </motion.g>

            {/* Right Looming Shadowy Predator Silhouette + Glowing Eyes */}
            <motion.g
              initial={{ opacity: 0, y: 24 }}
              animate={{
                opacity: predatorsOpacity,
                y: percent > 70 ? -12 : 0,
              }}
              transition={{ duration: 0.65, ease: 'easeOut' }}
            >
              <path
                d="M 745 520 C 735 215, 785 78, 915 86 C 1060 95, 1095 260, 1095 520 Z"
                fill="#0D0302"
                fillOpacity="0.88"
              />
              {/* Right Predator Eyes */}
              <g filter="url(#eye-glow)">
                <path d="M 838 196 Q 872 215 906 205 Q 872 226 838 196 Z" fill="#FFF4EE" />
                <path d="M 988 198 Q 952 216 918 205 Q 952 228 988 198 Z" fill="#FFF4EE" />
              </g>
            </motion.g>

            {/* Floor Reflection Under Desk */}
            <ellipse cx="600" cy="512" rx="340" ry="38" fill="url(#floor-glow)" />

            {/* Right Volumetric Spotlight Cone */}
            <motion.g
              animate={{ opacity: rightBeamOpacity }}
              transition={{ duration: 0.45 }}
            >
              <polygon
                points="990,262 680,520 430,510"
                fill="url(#beam-right)"
              />
              <circle cx="990" cy="262" r="24" fill="#FFF6F0" filter="url(#eye-glow)" />
            </motion.g>

            {/* Left Volumetric Spotlight Cone */}
            <motion.g
              animate={{ opacity: leftBeamOpacity }}
              transition={{ duration: 0.45 }}
            >
              <polygon
                points="210,262 765,510 520,520"
                fill="url(#beam-left)"
              />
              <circle cx="210" cy="262" r="24" fill="#FFF6F0" filter="url(#eye-glow)" />
            </motion.g>

            {/* Minimalist Desk + Lone Signer Silhouette in Center */}
            <g transform="translate(470, 385)">
              {/* Desk surface & legs */}
              <rect x="20" y="56" width="220" height="7" rx="2" fill="#2A0E09" />
              <rect x="34" y="63" width="5" height="62" fill="#220B07" />
              <rect x="220" y="63" width="5" height="62" fill="#220B07" />
              {/* Glowing unsigned transaction screen on desk */}
              <rect x="135" y="47" width="38" height="8" rx="2" fill="#FFE7DC" />

              {/* Chair */}
              <rect x="74" y="42" width="5" height="82" fill="#1C0805" />
              <rect x="74" y="84" width="38" height="5" fill="#1C0805" />
              <rect x="108" y="89" width="4" height="35" fill="#1C0805" />

              {/* Seated User Silhouette (Reacting slightly when caught in spotlights) */}
              <motion.g
                animate={{
                  x: percent > 82 ? -6 : 0,
                  rotate: percent > 82 ? -4 : 0,
                }}
                transition={{ duration: 0.35 }}
                style={{ originX: '100px', originY: '80px' }}
              >
                <circle cx="105" cy="18" r="11" fill="#F7C7B7" />
                <path
                  d="M 94 34 C 94 28, 118 28, 120 38 L 128 54 L 146 54 L 146 60 L 118 60 L 112 78 L 138 78 L 146 118 L 136 120 L 128 88 L 96 88 L 92 66 Z"
                  fill="#E8A996"
                />
              </motion.g>
            </g>
          </svg>

          {/* Bottom-Left Narrative Caption */}
          <div className="absolute bottom-8 left-6 sm:left-10 z-20 max-w-xs hidden sm:block">
            <p className="font-sans text-xs text-[#F5C6B4]/80 leading-relaxed">
              {percent < 45
                ? isTr
                  ? 'Bir kullanıcı imzasız bir Solana işlemini imzalamaya hazırlanıyor…'
                  : 'A user prepares to sign an unsigned Solana transaction…'
                : percent < 85
                  ? isTr
                    ? 'Gizli slippage ve eksik IDL alanları ekranın altında saklanıyor…'
                    : 'Hidden slippage & omitted IDL fields lurk beneath the prompt…'
                  : isTr
                    ? 'IntentDiff Clear Signing ile her bayt aydınlatılıyor.'
                    : 'Illuminating every byte with IntentDiff Clear Signing.'}
            </p>
          </div>

          {/* Bottom-Right Iconic Giant Editorial Italic Percentage Counter (00:00–00:04) */}
          <div className="absolute bottom-5 right-6 sm:right-12 z-20">
            <span className="font-serif italic text-[68px] sm:text-[96px] leading-none tracking-[-0.04em] text-[#FFF3EC] tabular-nums">
              {percent}%
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
