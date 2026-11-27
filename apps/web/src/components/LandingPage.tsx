'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertOctagon,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Lock,
  Play,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import type { PresetsApiResponse } from '@/lib/types';
import { truncateAddress } from '@/lib/format';
import { FlutedGlassCanvas } from './FlutedGlassCanvas';
import {
  BarcodeMetricColumn,
  CountUpNumber,
  SteppedCurtain,
} from './EditorialTransitions';
import { SpotlightPreloader } from './SpotlightPreloader';
import { Reveal } from './LiquidMotion';

interface LandingPageProps {
  initialData: PresetsApiResponse | null;
}

const ENGINE_CARDS = [
  {
    num: '01',
    title: 'Signing Inspector',
    tab: 'inspector',
    desc: 'Compares User Intent, compiled Solana wire bytes, and Codama sRFC 39 previews side-by-side to isolate builder vs. IDL drift.',
    tag: '3-Layer Diff',
  },
  {
    num: '02',
    title: 'Mutation Lab',
    tab: 'lab',
    desc: 'Mutates minAmountOut, swaps recipients, drifts decimals, or injects skip:"always" to expose frozen hardware screens before merge.',
    tag: 'Blind-Spot Probe',
  },
  {
    num: '03',
    title: 'sRFC 41 Collapse',
    tab: 'srfc41',
    desc: 'Strips ComputeBudget and ATA scaffolding to reduce 5 raw instructions into 1 net user intent — halting immediately on hidden drains.',
    tag: '5 → 1 Reducer',
  },
  {
    num: '04',
    title: 'Live Chain Auditor',
    tab: 'live',
    desc: 'Fetches real finalized Devnet or Mainnet wire bytes over JSON-RPC, guards legacy Stake Clock layouts, and renders Codama live.',
    tag: 'Live RPC',
  },
  {
    num: '05',
    title: 'IDL & PR Studio',
    tab: 'custom',
    desc: 'Edit any Codama sRFC 39 JSON AST in browser, inject faults in one click, and preview the exact GitHub Actions PR gate report.',
    tag: 'CI Gate',
  },
] as const;

export function LandingPage({ initialData }: LandingPageProps) {
  const [heroMode, setHeroMode] = useState<'healthy' | 'blindspot'>('healthy');
  const [activeCard, setActiveCard] = useState<number>(1);
  const [replayKey, setReplayKey] = useState<number>(0);

  const healthyPreset = initialData?.presets.find((p) => p.id === 'swap-pass');
  const blindSpotPreset = initialData?.presets.find((p) => p.id === 'swap-blind-spot');
  const devnet = initialData?.devnet;

  const isHealthy = heroMode === 'healthy';
  const activePreset = isHealthy ? healthyPreset : blindSpotPreset;
  const previewText =
    activePreset?.report.previewLayer.preview?.interpolatedIntent ??
    (isHealthy
      ? 'Swap 100 USDC for at least 0.62 SOL to DbTxNudxvQENY5RCsXSMLjG9xnUkMqHNV3fkhmazoJYf'
      : 'Swap 100 USDC to DbTxNudxvQENY5RCsXSMLjG9xnUkMqHNV3fkhmazoJYf');

  const blindSpotFinding = blindSpotPreset?.report.mutations.findings.find(
    (f) => f.status === 'BLIND_SPOT',
  );

  const cycleCard = (dir: -1 | 1) => {
    setActiveCard((prev) => (prev + dir + ENGINE_CARDS.length) % ENGINE_CARDS.length);
  };

  return (
    <div className="min-h-screen bg-[#060608] text-[#F5F5F7] relative overflow-x-clip flex flex-col">
      {/* ================================================================
          CHAPTER 0: NOIR SPOTLIGHT PREDATOR PRELOADER (video 00:00–00:05)
      ================================================================ */}
      <SpotlightPreloader key={replayKey} forceOpen={replayKey > 0} />

      {/* FIXED 3-PIECE DETACHED EDITORIAL TOP BAR (expands smoothly like video 00:06–00:07) */}
      <motion.header
        initial={{ opacity: 0, y: -14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="fixed top-5 inset-x-0 z-50 px-4 sm:px-8 pointer-events-none"
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          {/* Left Detached Brand Pill */}
          <Link
            href="/"
            className="pointer-events-auto inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-white/92 backdrop-blur-xl text-[#0A0A0D] shadow-[0_10px_30px_-10px_rgba(0,0,0,0.35)] border border-black/[0.06] hover:bg-white transition-colors"
          >
            <span className="w-2 h-2 rounded-full bg-[#30D158]" />
            <span className="font-display font-bold tracking-[-0.03em] text-[15px]">
              IntentDiff
            </span>
          </Link>

          {/* Center Detached Expanding Navigation Pill */}
          <motion.nav
            initial={{ scaleX: 0.65, opacity: 0 }}
            animate={{ scaleX: 1, opacity: 1 }}
            transition={{ duration: 0.85, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
            aria-label="Primary"
            className="pointer-events-auto hidden md:flex items-center gap-1 px-2.5 py-2 rounded-xl bg-white/92 backdrop-blur-xl text-[#1D1D1F] shadow-[0_10px_30px_-10px_rgba(0,0,0,0.3)] border border-black/[0.06] font-sans text-[13px] font-medium origin-center"
          >
            <a
              href="#statement"
              className="px-3.5 py-1.5 rounded-lg hover:bg-black/[0.06] transition-colors"
            >
              Mission
            </a>
            <a
              href="#engines"
              className="px-3.5 py-1.5 rounded-lg hover:bg-black/[0.06] transition-colors"
            >
              Engines
            </a>
            <a
              href="#metrics"
              className="px-3.5 py-1.5 rounded-lg hover:bg-black/[0.06] transition-colors"
            >
              Proof
            </a>
            <a
              href="#live-diff"
              className="px-3.5 py-1.5 rounded-lg hover:bg-black/[0.06] transition-colors"
            >
              Live Diff
            </a>
            <Link
              href="/studio?tab=live"
              className="px-3.5 py-1.5 rounded-lg hover:bg-black/[0.06] transition-colors inline-flex items-center gap-1.5"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#30D158]" />
              Live Chain
            </Link>
          </motion.nav>

          {/* Right Detached Ink-Black CTA Pill */}
          <Link
            href="/studio"
            className="pointer-events-auto inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0A0A0D] text-white font-sans text-[13px] font-semibold shadow-[0_12px_30px_-10px_rgba(0,0,0,0.55)] border border-white/15 hover:bg-[#1C1C22] transition-colors"
          >
            <span>Launch Studio</span>
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>
      </motion.header>

      <main className="flex-1">
        {/* ================================================================
            CHAPTER 1: FULL-VIEWPORT FLUTED / REEDED GLASS HERO (00:06-00:12)
        ================================================================ */}
        <section className="relative min-h-[94vh] w-full flex flex-col items-center justify-center overflow-hidden px-4 sm:px-6 pt-28 pb-20">
          {/* Live 60fps WebGL Vertical Fluted Glass Shader */}
          <FlutedGlassCanvas alertMode={!isHealthy} />

          {/* Centered High-Contrast Editorial Serif Hero */}
          <div className="relative z-10 max-w-4xl mx-auto text-center space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/65 backdrop-blur-md border border-black/10 text-[#111114] font-mono text-xs font-medium"
            >
              <span className="w-2 h-2 rounded-full bg-[#16A34A]" />
              <span>Solana Clear Signing CI · Live on Devnet</span>
            </motion.div>

            {/* De-blurring Editorial Serif Headline (video 00:06 -> 00:07) */}
            <motion.h1
              initial={{ opacity: 0, y: 24, filter: 'blur(14px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              transition={{ duration: 1.0, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="font-serif text-[56px] sm:text-[84px] lg:text-[106px] leading-[0.94] tracking-[-0.03em] text-[#0A0A0D]"
            >
              <span className="block">
                Verify <em className="italic font-normal">Every</em>
              </span>
              <span className="block mt-1">
                <em className="italic font-normal">Solana</em> Signature
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="font-sans text-[15px] sm:text-[17px] text-[#141418]/85 max-w-xl mx-auto leading-relaxed font-medium"
            >
              From hidden slippage and decimal drift to legacy Stake layouts, IntentDiff verifies
              that user intent, wire bytes, and Codama Clear Signing screens always match before a
              pull request merges.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.36, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-wrap items-center justify-center gap-3 pt-2"
            >
              <Link
                href="/studio"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-[#0A0A0D] text-white font-sans text-sm font-semibold shadow-[0_18px_40px_-14px_rgba(0,0,0,0.6)] hover:bg-[#1C1C22] transition-all hover:-translate-y-0.5"
              >
                <span>Open Studio</span>
                <ArrowUpRight className="w-4 h-4" />
              </Link>
              <a
                href="#live-diff"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/75 backdrop-blur-md text-[#0A0A0D] border border-black/12 font-sans text-sm font-semibold hover:bg-white transition-all hover:-translate-y-0.5"
              >
                <span>Test Live Diff</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </motion.div>

            {/* Interactive Mood Switch + Replay Intro Trigger */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.65, delay: 0.5 }}
              className="pt-4 flex flex-wrap items-center justify-center gap-3"
            >
              <div className="inline-flex p-1 rounded-full bg-black/15 backdrop-blur-md border border-black/10">
                <button
                  type="button"
                  onClick={() => setHeroMode('healthy')}
                  className={`px-4 py-1.5 rounded-full font-mono text-xs transition-all cursor-pointer ${
                    isHealthy
                      ? 'bg-[#0A0A0D] text-white shadow'
                      : 'text-[#141418]/80 hover:text-[#0A0A0D]'
                  }`}
                >
                  Healthy PR
                </button>
                <button
                  type="button"
                  onClick={() => setHeroMode('blindspot')}
                  className={`px-4 py-1.5 rounded-full font-mono text-xs transition-all cursor-pointer ${
                    !isHealthy
                      ? 'bg-[#0A0A0D] text-white shadow'
                      : 'text-[#141418]/80 hover:text-[#0A0A0D]'
                  }`}
                >
                  Blind Spot PR
                </button>
              </div>

              <button
                type="button"
                onClick={() => setReplayKey((k) => k + 1)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/55 hover:bg-white/80 backdrop-blur-md border border-black/10 font-mono text-[11px] font-medium text-[#141418] cursor-pointer transition-colors"
              >
                <Play className="w-3 h-3 fill-current" />
                Replay Intro
              </button>
            </motion.div>
          </div>
        </section>

        {/* STEPPED CURTAIN TRANSITION: FLUTED HERO -> PITCH BLACK (00:14-00:16) */}
        <SteppedCurtain
          topBg={isHealthy ? '#C7C3ED' : '#E77B4F'}
          bottomBg="#060608"
          barColor={isHealthy ? '#D3CFF4' : '#EE9168'}
        />

        {/* ================================================================
            CHAPTER 2: PITCH-BLACK PARTING STATEMENT WITH INLINE MEDIA PILL (00:17-00:21)
        ================================================================ */}
        <section
          id="statement"
          className="relative bg-[#060608] text-white py-28 sm:py-40 px-4 sm:px-8 overflow-hidden"
        >
          {/* Organic blue flowing editorial vector path (video 00:18-00:21) */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1200 600"
            fill="none"
            className="pointer-events-none absolute inset-0 w-full h-full opacity-30"
          >
            <motion.path
              initial={{ pathLength: 0 }}
              whileInView={{ pathLength: 1 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 1.6, ease: [0.16, 1, 0.3, 1] }}
              d="M 120 70 C 370 250, 290 480, 560 565"
              stroke="#3B82F6"
              strokeWidth="1.3"
            />
            <motion.path
              initial={{ pathLength: 0 }}
              whileInView={{ pathLength: 1 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 1.9, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
              d="M 270 570 C 420 340, 620 260, 760 35"
              stroke="#60A5FA"
              strokeWidth="0.9"
              strokeOpacity="0.65"
            />
          </svg>

          <div className="relative z-10 max-w-6xl mx-auto space-y-24">
            {/* Parting Words Animation (00:17 -> 00:19): Signing & Path part outward to reveal live pill */}
            <div className="text-center">
              <h2 className="font-serif text-[44px] sm:text-[70px] lg:text-[90px] leading-[1.06] tracking-[-0.025em] text-white">
                <motion.span
                  initial={{ opacity: 0, y: 24, rotate: -2 }}
                  whileInView={{ opacity: 1, y: 0, rotate: 0 }}
                  viewport={{ once: true, amount: 0.4 }}
                  transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                  className="block"
                >
                  A Clear
                </motion.span>

                <span className="flex flex-wrap items-center justify-center gap-x-4 gap-y-3 my-1">
                  <motion.span
                    initial={{ x: 24, opacity: 0 }}
                    whileInView={{ x: 0, opacity: 1 }}
                    viewport={{ once: true, amount: 0.4 }}
                    transition={{ duration: 0.75, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
                  >
                    Signing
                  </motion.span>

                  {/* Expanding Inline Interactive Live Pill (video 00:19-00:20) */}
                  <motion.button
                    type="button"
                    initial={{ scaleX: 0, opacity: 0 }}
                    whileInView={{ scaleX: 1, opacity: 1 }}
                    viewport={{ once: true, amount: 0.4 }}
                    transition={{ duration: 0.7, delay: 0.28, ease: [0.16, 1, 0.3, 1] }}
                    onClick={() => setHeroMode(isHealthy ? 'blindspot' : 'healthy')}
                    title="Click to toggle Healthy vs Blind Spot"
                    className={`inline-flex items-center gap-2.5 px-5 py-2.5 rounded-2xl border align-middle font-mono text-xs sm:text-sm transition-colors cursor-pointer hover:scale-[1.04] origin-center ${
                      isHealthy
                        ? 'bg-[#0F1E16] border-[#30D158]/50 text-[#30D158] shadow-[0_0_32px_-8px_rgba(48,209,88,0.45)]'
                        : 'bg-[#251011] border-[#FF453A]/60 text-[#FF453A] shadow-[0_0_32px_-8px_rgba(255,69,58,0.5)]'
                    }`}
                  >
                    <Lock className="w-4 h-4 shrink-0" />
                    <span>{isHealthy ? '0.62 SOL · PASS' : '0.31 SOL · HIDDEN'}</span>
                  </motion.button>

                  <motion.span
                    initial={{ x: -24, opacity: 0 }}
                    whileInView={{ x: 0, opacity: 1 }}
                    viewport={{ once: true, amount: 0.4 }}
                    transition={{ duration: 0.75, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
                  >
                    Path
                  </motion.span>
                </span>

                <motion.span
                  initial={{ opacity: 0, y: 24, rotate: 1.5 }}
                  whileInView={{ opacity: 1, y: 0, rotate: 0 }}
                  viewport={{ once: true, amount: 0.4 }}
                  transition={{ duration: 0.75, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="block italic font-normal text-white/90"
                >
                  Zero Blind Spots
                </motion.span>
              </h2>
            </div>

            {/* Editorial Split Metadata + Prose Row */}
            <Reveal
              delay={0.1}
              className="grid grid-cols-1 md:grid-cols-12 gap-8 pt-6 border-t border-white/10 items-start"
            >
              <div className="md:col-span-3 font-mono text-xs uppercase tracking-[0.14em] text-[#8E8E93]">
                ABOUT INTENTDIFF
              </div>
              <div className="md:col-span-3 space-y-4">
                <div className="font-mono text-xs uppercase tracking-[0.14em] text-[#8E8E93]">
                  DEVNET PROOF
                </div>
                <a
                  href={
                    devnet?.explorerUrl ??
                    'https://explorer.solana.com/address/A1s6upNL9nMgTxYTUhUzJWvXQ3dvybDBqG4xEisTxsP7?cluster=devnet'
                  }
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2.5 group"
                >
                  <span className="w-9 h-9 rounded-full bg-white/[0.08] border border-white/15 flex items-center justify-center text-[#30D158]">
                    <ShieldCheck className="w-4 h-4" />
                  </span>
                  <div className="text-left">
                    <div className="font-mono text-xs text-white group-hover:text-[#30D158] transition-colors">
                      {truncateAddress(
                        devnet?.programId ?? 'A1s6upNL9nMgTxYTUhUzJWvXQ3dvybDBqG4xEisTxsP7',
                        6,
                        5,
                      )}
                    </div>
                    <div className="font-sans text-[11px] text-[#8E8E93]">
                      Live Anchor Program · Devnet ↗
                    </div>
                  </div>
                </a>
              </div>
              <div className="md:col-span-6 space-y-4 font-sans text-sm sm:text-[15px] text-[#D1D1D6] leading-relaxed">
                <p>
                  Solana applications already test that transactions execute on-chain. Yet a single
                  omitted Codama field or wrong decimal scale can make a hardware wallet screen lie
                  to every user — while every unit test still passes.
                </p>
                <p className="text-[#8E8E93]">
                  IntentDiff compares independent user expectations, compiled{' '}
                  <code className="font-mono text-white">@solana/kit</code> unsigned wire bytes, and
                  live <code className="font-mono text-white">@codama/dynamic-instructions</code>{' '}
                  previews — then mutates critical fields one by one to catch blind spots at PR
                  time.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ================================================================
            CHAPTER 3: DEEP MIDNIGHT NAVY 3D CURVED ENGINE CAROUSEL (00:22-00:29)
        ================================================================ */}
        <section
          id="engines"
          className="relative bg-[#07141E] text-white py-28 sm:py-36 px-4 sm:px-8 overflow-hidden"
        >
          {/* Floating Geometric Scale & Translucent Byte Sheets Backdrop (inspired by video 00:25-00:29) */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1200 620"
            fill="none"
            className="pointer-events-none absolute inset-0 w-full h-full opacity-25"
          >
            {/* Balance Scale Silhouette representing Intent vs Bytes Equilibrium */}
            <g stroke="#38BDF8" strokeWidth="1.4" strokeOpacity="0.65">
              <line x1="600" y1="90" x2="600" y2="510" />
              <line x1="390" y1="185" x2="810" y2="165" />
              <circle cx="600" cy="175" r="9" fill="#0EA5E9" fillOpacity="0.4" />
              {/* Left pan */}
              <line x1="390" y1="185" x2="345" y2="300" />
              <line x1="390" y1="185" x2="435" y2="300" />
              <path d="M 335 300 Q 390 335 445 300 Z" fill="#0284C7" fillOpacity="0.22" />
              {/* Right pan */}
              <line x1="810" y1="165" x2="765" y2="280" />
              <line x1="810" y1="165" x2="855" y2="280" />
              <path d="M 755 280 Q 810 315 865 280 Z" fill="#0284C7" fillOpacity="0.22" />
            </g>
            {/* Drifting floating receipt sheets */}
            <rect
              x="160"
              y="420"
              width="78"
              height="52"
              rx="4"
              transform="rotate(-14 160 420)"
              fill="#E2E8F0"
              fillOpacity="0.16"
            />
            <rect
              x="960"
              y="130"
              width="72"
              height="46"
              rx="4"
              transform="rotate(18 960 130)"
              fill="#E2E8F0"
              fillOpacity="0.14"
            />
          </svg>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[740px] h-[420px] rounded-full bg-sky-500/14 blur-[150px]"
          />

          <div className="relative z-10 max-w-6xl mx-auto">
            <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-14">
              <h2 className="font-serif text-[46px] sm:text-[66px] lg:text-[78px] leading-[1.0] tracking-[-0.025em] text-white">
                Our <em className="italic font-normal">Verification</em>
                <span className="block">Engines</span>
              </h2>

              <div className="flex items-center gap-2.5 self-start sm:self-end">
                <button
                  type="button"
                  onClick={() => cycleCard(-1)}
                  aria-label="Previous engine"
                  className="w-11 h-11 rounded-full bg-white/[0.08] border border-white/15 flex items-center justify-center text-white hover:bg-white/[0.16] cursor-pointer transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => cycleCard(1)}
                  aria-label="Next engine"
                  className="w-11 h-11 rounded-full bg-white/[0.08] border border-white/15 flex items-center justify-center text-white hover:bg-white/[0.16] cursor-pointer transition-colors"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </Reveal>

            {/* 3D Curved Perspective Deck */}
            <div
              style={{ perspective: 1400 }}
              className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 items-stretch"
            >
              {ENGINE_CARDS.map((card, idx) => {
                const isActive = activeCard === idx;
                const offset = idx - activeCard;
                const rotateY = Math.max(-18, Math.min(18, offset * -8));
                const translateY = Math.abs(offset) * 18;

                return (
                  <motion.div
                    key={card.num}
                    onMouseEnter={() => setActiveCard(idx)}
                    animate={{
                      rotateY,
                      y: translateY,
                      scale: isActive ? 1.05 : 0.95,
                      opacity: Math.max(0.68, 1 - Math.abs(offset) * 0.12),
                    }}
                    transition={{ type: 'spring', stiffness: 250, damping: 24 }}
                    style={{ transformStyle: 'preserve-3d' }}
                    className="h-full"
                  >
                    <Link
                      href={`/studio?tab=${card.tab}`}
                      className={`group h-full min-h-[300px] rounded-2xl p-6 flex flex-col justify-between border transition-colors ${
                        isActive
                          ? 'bg-[#0C1E2D]/95 border-white/30 shadow-[0_32px_70px_-20px_rgba(0,0,0,0.9)]'
                          : 'bg-[#081722]/80 border-white/[0.08] hover:border-white/20'
                      }`}
                    >
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xs text-[#8E9BA8]">• {card.num}</span>
                          <span className="font-mono text-[10px] uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/[0.06] border border-white/10 text-[#CBD5E1]">
                            {card.tag}
                          </span>
                        </div>

                        <h3 className="font-serif text-[28px] leading-[1.1] text-white tracking-[-0.015em]">
                          {card.title}
                        </h3>

                        <p className="font-sans text-[13px] text-[#9BB0C1] leading-relaxed">
                          {card.desc}
                        </p>
                      </div>

                      <div className="pt-5 mt-5 border-t border-white/[0.08] flex items-center justify-between font-sans text-xs font-medium text-white/90 group-hover:text-white">
                        <span>Open in Studio</span>
                        <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ================================================================
            CHAPTER 4: PITCH-BLACK COUNT-UP BARCODE-LINE METRICS (00:31-00:34)
        ================================================================ */}
        <section
          id="metrics"
          className="relative bg-[#060608] text-white py-28 sm:py-36 px-4 sm:px-8"
        >
          <div className="max-w-6xl mx-auto space-y-20">
            <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-8">
              <h2 className="font-serif text-[56px] sm:text-[80px] lg:text-[98px] leading-[0.94] tracking-[-0.03em] text-white">
                <CountUpNumber target={100} suffix="%" />{' '}
                <em className="italic font-normal">Auditable</em>
              </h2>

              <div className="max-w-sm space-y-4">
                <p className="font-sans text-sm text-[#A1A1A6] leading-relaxed">
                  Every byte verified locally, in GitHub Actions CI, and live against our deployed
                  Solana Devnet Anchor program — with zero blind-signing guesswork.
                </p>
                <Link
                  href="/studio?tab=live"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#0A0A0D] font-sans text-xs font-semibold hover:bg-white/90 transition-colors"
                >
                  <span>Inspect Live Devnet</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </Reveal>

            {/* 4 Rising Vertical Barcode-Line Metric Columns with Live Count-Up */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 items-end pt-6">
              <BarcodeMetricColumn
                numericTarget={24}
                suffix=" / 24"
                title="Core Conformance Tests"
                subtitle="Swap, Stake & RPC wire decoders"
                barHeightPx={104}
                delay={0.04}
              />
              <BarcodeMetricColumn
                numericTarget={5}
                suffix=" / 5"
                title="Mutation Blind-Spot Probes"
                subtitle="Amount, recipient & extra signers"
                barHeightPx={160}
                delay={0.14}
              />
              <BarcodeMetricColumn
                staticValue="5 → 1"
                title="sRFC 41 Flow Collapse"
                subtitle="Scaffolding stripped, leakage halted"
                barHeightPx={220}
                delay={0.24}
              />
              <BarcodeMetricColumn
                numericTarget={181}
                suffix=" KB"
                title="Live Devnet Anchor Binary"
                subtitle="Verified CLEAR_SIGNED on-chain"
                barHeightPx={290}
                delay={0.34}
              />
            </div>
          </div>
        </section>

        {/* STEPPED CURTAIN TRANSITION: PITCH BLACK -> GALLERY WHITE (00:35-00:36) */}
        <SteppedCurtain topBg="#060608" bottomBg="#F7F7F9" barColor="#0A0A0D" />

        {/* ================================================================
            CHAPTER 5: CRISP GALLERY-WHITE LIVE DIFF & CI FINALE (00:37-00:39)
        ================================================================ */}
        <section
          id="live-diff"
          className="relative bg-[#F7F7F9] text-[#0A0A0D] py-24 sm:py-32 px-4 sm:px-8"
        >
          <div className="max-w-6xl mx-auto space-y-14">
            <Reveal className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="space-y-2">
                <h2 className="font-serif text-[46px] sm:text-[64px] leading-[1.0] tracking-[-0.03em] text-[#0A0A0D]">
                  Live <em className="italic font-normal">Clear Signing</em> Gate
                </h2>
                <p className="font-sans text-sm sm:text-base text-[#52525B] max-w-xl">
                  Toggle between a healthy pull request and a blind-spot regression powered live by{' '}
                  <code className="font-mono text-[#0A0A0D] font-medium">
                    @codama/dynamic-instructions@1.0.0
                  </code>
                  .
                </p>
              </div>

              <div className="inline-flex p-1 rounded-xl bg-black/[0.06] border border-black/[0.08] self-start">
                <button
                  type="button"
                  onClick={() => setHeroMode('healthy')}
                  className={`px-4 py-2 rounded-lg font-sans text-xs font-semibold transition-all cursor-pointer ${
                    isHealthy ? 'bg-[#0A0A0D] text-white shadow' : 'text-[#52525B] hover:text-black'
                  }`}
                >
                  Healthy PR (Exit 0)
                </button>
                <button
                  type="button"
                  onClick={() => setHeroMode('blindspot')}
                  className={`px-4 py-2 rounded-lg font-sans text-xs font-semibold transition-all cursor-pointer ${
                    !isHealthy ? 'bg-[#DC2626] text-white shadow' : 'text-[#52525B] hover:text-black'
                  }`}
                >
                  Blind Spot PR (Exit 1)
                </button>
              </div>
            </Reveal>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-6 rounded-3xl bg-white border border-black/10 p-6 sm:p-8 shadow-[0_24px_60px_-28px_rgba(0,0,0,0.14)] flex flex-col justify-between gap-6">
                <div className="space-y-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-[#52525B]">
                      <Lock className="w-3.5 h-3.5" />
                      Hardware Preview · sRFC 39
                    </span>
                    <span
                      className={`font-mono text-xs font-semibold px-3 py-1 rounded-full ${
                        isHealthy
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-red-50 text-red-700 border border-red-200'
                      }`}
                    >
                      {isHealthy ? 'PASS · EXIT 0' : 'BLIND SPOT · EXIT 1'}
                    </span>
                  </div>

                  <AnimatePresence mode="wait">
                    <motion.div
                      key={heroMode}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-4"
                    >
                      <p className="font-serif text-2xl sm:text-3xl text-[#0A0A0D] leading-snug break-words">
                        {previewText}
                      </p>

                      <div className="rounded-2xl bg-[#F7F7F9] border border-black/[0.07] divide-y divide-black/[0.06] text-xs font-mono">
                        <div className="px-4 py-3 flex items-center justify-between">
                          <span className="text-[#52525B]">User Intent</span>
                          <span className="text-[#0A0A0D] font-semibold">100 USDC → min 0.62 SOL</span>
                        </div>
                        <div className="px-4 py-3 flex items-center justify-between">
                          <span className="text-[#52525B]">Signed Tx Bytes</span>
                          <span className={isHealthy ? 'text-emerald-700 font-semibold' : 'text-red-600 font-semibold'}>
                            {isHealthy ? '0.62 SOL (620M lamports)' : '0.31 SOL (-50% mutated)'}
                          </span>
                        </div>
                        <div className="px-4 py-3 flex items-center justify-between">
                          <span className="text-[#52525B]">Wallet Display</span>
                          <span className={isHealthy ? 'text-[#0A0A0D] font-semibold' : 'text-red-600 font-semibold'}>
                            {isHealthy ? '0.62 SOL visible' : 'Omitted (skip: always)'}
                          </span>
                        </div>
                      </div>

                      {isHealthy ? (
                        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-center gap-2.5 text-xs text-emerald-900">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span>All 5 mutation probes visibly updated the Clear Signing prompt.</span>
                        </div>
                      ) : (
                        <div className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 flex items-start gap-2.5 text-xs text-red-900">
                          <AlertOctagon className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                          <span>
                            {blindSpotFinding?.explanation ??
                              'minAmountOut halved in signed bytes while hardware prompt stayed identical.'}
                          </span>
                        </div>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Link
                    href="/studio"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0A0A0D] text-white font-sans text-xs font-semibold hover:bg-[#1E1E24] transition-colors"
                  >
                    <span>Open Full Studio</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </Link>
                  <Link
                    href="/studio?tab=lab"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#F4F4F6] border border-black/10 text-[#0A0A0D] font-sans text-xs font-semibold hover:bg-black/[0.08] transition-colors"
                  >
                    <span>Mutate in Lab</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-6 rounded-3xl bg-[#0A0A0D] text-white overflow-hidden shadow-[0_28px_70px_-24px_rgba(0,0,0,0.45)] flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 bg-white/[0.03]">
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full bg-[#FF5F56]" />
                      <span className="w-3 h-3 rounded-full bg-[#FFBD2E]" />
                      <span className="w-3 h-3 rounded-full bg-[#27C93F]" />
                    </div>
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#A1A1A6]">
                      <Terminal className="w-3.5 h-3.5" />
                      GitHub Actions · intentdiff-gate
                    </span>
                    <span
                      className={`font-mono text-[11px] px-2.5 py-0.5 rounded-full ${
                        isHealthy
                          ? 'bg-[#30D158]/15 text-[#30D158]'
                          : 'bg-[#FF453A]/15 text-[#FF453A]'
                      }`}
                    >
                      {isHealthy ? 'EXIT 0' : 'EXIT 1'}
                    </span>
                  </div>

                  <div className="p-6 sm:p-7 font-mono text-xs space-y-4">
                    <div className="text-[#A1A1A6]">$ npm run verify:signing -- --mutate</div>

                    <div className="rounded-2xl border border-white/10 overflow-hidden">
                      <div className="grid grid-cols-3 bg-white/[0.04] px-4 py-2.5 text-[11px] uppercase text-[#8E8E93]">
                        <span>Layer</span>
                        <span>Status</span>
                        <span>Detail</span>
                      </div>
                      <div className="divide-y divide-white/[0.07]">
                        <div className="grid grid-cols-3 px-4 py-3">
                          <span>01 Message</span>
                          <span className="text-[#30D158]">PASS</span>
                          <span className="text-[#A1A1A6]">Wire bytes valid</span>
                        </div>
                        <div className="grid grid-cols-3 px-4 py-3">
                          <span>02 Preview</span>
                          <span className={isHealthy ? 'text-[#30D158]' : 'text-[#FF453A]'}>
                            {isHealthy ? 'PASS' : 'FAIL'}
                          </span>
                          <span className={isHealthy ? 'text-[#A1A1A6]' : 'text-[#FFD0CD]'}>
                            {isHealthy ? '0.62 SOL shown' : 'minAmountOut omitted'}
                          </span>
                        </div>
                        <div className="grid grid-cols-3 px-4 py-3">
                          <span>03 Mutate</span>
                          <span className={isHealthy ? 'text-[#30D158]' : 'text-[#FF453A]'}>
                            {isHealthy ? '5/5 VISIBLE' : 'BLIND_SPOT'}
                          </span>
                          <span className={isHealthy ? 'text-[#A1A1A6]' : 'text-[#FFD0CD]'}>
                            {isHealthy ? 'Zero blind spots' : '0.62 → 0.31 invisible'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-2 text-[11px] text-[#8E8E93] space-y-1">
                      <div>
                        Devnet Program:{' '}
                        <a
                          href={
                            devnet?.explorerUrl ??
                            'https://explorer.solana.com/address/A1s6upNL9nMgTxYTUhUzJWvXQ3dvybDBqG4xEisTxsP7?cluster=devnet'
                          }
                          target="_blank"
                          rel="noreferrer"
                          className="text-white underline decoration-white/30 hover:decoration-white"
                        >
                          {truncateAddress(
                            devnet?.programId ?? 'A1s6upNL9nMgTxYTUhUzJWvXQ3dvybDBqG4xEisTxsP7',
                            8,
                            6,
                          )}
                        </a>
                      </div>
                      {devnet?.sampleSwapSignature && (
                        <div>
                          Live Swap Proof:{' '}
                          <Link
                            href="/studio?tab=live"
                            className="text-[#30D158] underline decoration-[#30D158]/40 hover:decoration-[#30D158]"
                          >
                            {truncateAddress(devnet.sampleSwapSignature, 8, 6)} (CLEAR_SIGNED)
                          </Link>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="px-6 py-4 border-t border-white/10 bg-white/[0.02] flex items-center justify-between text-xs">
                  <span className="font-mono text-[#8E8E93]">MIT Open Source · @solana/kit</span>
                  <Link
                    href="/studio?tab=custom"
                    className="font-sans font-medium text-white hover:text-[#30D158] transition-colors inline-flex items-center gap-1"
                  >
                    Test Custom IDL
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Clean Minimal Editorial Footer */}
      <footer className="bg-[#060608] text-[#8E8E93] border-t border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2.5 text-white">
            <span className="w-2 h-2 rounded-full bg-[#30D158]" />
            <span className="font-display font-semibold">IntentDiff Studio</span>
            <span className="text-[#8E8E93]">· Solana Clear Signing Conformance</span>
          </div>
          <div className="flex items-center gap-6 font-sans">
            <Link href="/studio" className="hover:text-white transition-colors">
              Studio
            </Link>
            <Link href="/studio?tab=lab" className="hover:text-white transition-colors">
              Mutation Lab
            </Link>
            <Link href="/studio?tab=live" className="hover:text-white transition-colors">
              Live Chain
            </Link>
            <Link href="/studio?tab=custom" className="hover:text-white transition-colors">
              IDL Tester
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
