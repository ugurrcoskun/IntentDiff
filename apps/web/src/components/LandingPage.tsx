'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertOctagon,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Lock,
  Radio,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  Wifi,
} from 'lucide-react';
import type { PresetsApiResponse } from '@/lib/types';
import { truncateAddress } from '@/lib/format';
import { Reveal, TiltGlassCard } from './LiquidMotion';

interface LandingPageProps {
  initialData: PresetsApiResponse | null;
}

export function LandingPage({ initialData }: LandingPageProps) {
  const [heroMode, setHeroMode] = useState<'healthy' | 'blindspot'>('healthy');

  const healthyPreset = initialData?.presets.find((p) => p.id === 'swap-pass');
  const blindSpotPreset = initialData?.presets.find((p) => p.id === 'swap-blind-spot');
  const devnet = initialData?.devnet;

  const activePreset = heroMode === 'healthy' ? healthyPreset : blindSpotPreset;
  const previewText =
    activePreset?.report.previewLayer.preview?.interpolatedIntent ??
    (heroMode === 'healthy'
      ? 'Swap 100 USDC for at least 0.62 SOL to DbTxNudxvQENY5RCsXSMLjG9xnUkMqHNV3fkhmazoJYf'
      : 'Swap 100 USDC to DbTxNudxvQENY5RCsXSMLjG9xnUkMqHNV3fkhmazoJYf');

  const blindSpotFinding = blindSpotPreset?.report.mutations.findings.find(
    (f) => f.status === 'BLIND_SPOT',
  );

  const isHealthy = heroMode === 'healthy';

  return (
    <div className="min-h-screen bg-liquid-canvas bg-grain relative overflow-x-clip flex flex-col">
      {/* Subtle Apple Wallpaper Aurora Ribbons */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-0"
      >
        <div className="animate-orb-slow absolute -top-40 left-1/4 w-[620px] h-[420px] rounded-full bg-blue-500/14 blur-[150px]" />
        <div className="animate-orb-reverse absolute top-24 -right-24 w-[480px] h-[480px] rounded-full bg-violet-400/10 blur-[150px]" />
        <div className="animate-orb-slow absolute bottom-0 left-1/3 w-[520px] h-[360px] rounded-full bg-sky-400/8 blur-[150px]" />
      </div>

      {/* Fixed Floating Apple Liquid Glass Capsule Navbar */}
      <motion.header
        initial={{ opacity: 0, y: -14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        className="fixed top-4 inset-x-0 z-50 px-4 sm:px-6"
      >
        <div className="max-w-6xl mx-auto liquid-glass-nav rounded-full px-5 sm:px-6 py-3.5 min-h-[72px] flex items-center justify-between gap-4">
          {/* Brand */}
          <Link href="/" className="flex items-center gap-3 min-w-0 group">
            <div className="w-9 h-9 rounded-full liquid-glass-pill flex items-center justify-center shrink-0">
              <div className="w-2.5 h-2.5 rounded-full bg-[#30D158] shadow-[0_0_12px_rgba(48,209,88,0.85)] group-hover:scale-110 transition-transform" />
            </div>
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="font-display font-semibold tracking-[-0.025em] text-lg text-white">
                IntentDiff
              </span>
              <span className="hidden sm:inline font-mono text-[11px] px-2.5 py-0.5 rounded-full bg-white/[0.07] border border-white/12 text-[#A1A1A6]">
                sRFC 39 · 41
              </span>
            </div>
          </Link>

          {/* Center Nav */}
          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-1.5 font-sans text-sm font-medium text-[#A1A1A6]"
          >
            <a
              href="#capabilities"
              className="px-4 py-2 rounded-full hover:text-white hover:bg-white/[0.08] transition-colors"
            >
              Capabilities
            </a>
            <a
              href="#live-proof"
              className="px-4 py-2 rounded-full hover:text-white hover:bg-white/[0.08] transition-colors"
            >
              On-Chain
            </a>
            <a
              href="#ci-gate"
              className="px-4 py-2 rounded-full hover:text-white hover:bg-white/[0.08] transition-colors"
            >
              CI Gate
            </a>
            <Link
              href="/studio?tab=live"
              className="px-4 py-2 rounded-full hover:text-white hover:bg-white/[0.08] transition-colors inline-flex items-center gap-2"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#30D158]" />
              Live Chain
            </Link>
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2.5 shrink-0">
            {devnet?.explorerUrl && (
              <a
                href={devnet.explorerUrl}
                target="_blank"
                rel="noreferrer"
                className="hidden lg:inline-flex items-center gap-2 px-3.5 py-2 rounded-full liquid-glass-pill font-mono text-xs text-[#D1D1D6] hover:text-white transition-colors"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#30D158]" />
                <span>Devnet {truncateAddress(devnet.programId, 4, 4)}</span>
                <ArrowUpRight className="w-3.5 h-3.5 opacity-70" />
              </a>
            )}
            <Link
              href="/studio"
              className="liquid-btn-primary rounded-full px-5 py-2.5 font-sans font-semibold text-sm inline-flex items-center gap-1.5"
            >
              Launch App
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </motion.header>

      <main className="relative z-10 flex-1 pt-28 sm:pt-32">
        {/* HERO SECTION — Apple Product Launch Composition */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-20 sm:pb-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
            {/* Left Copy — Pure Editorial Restraint */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 space-y-7"
            >
              <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full liquid-glass-pill text-xs font-medium text-[#D1D1D6]">
                <span className="w-2 h-2 rounded-full bg-[#30D158] shadow-[0_0_8px_rgba(48,209,88,0.8)]" />
                <span>Solana Clear Signing CI · Live on Devnet</span>
              </div>

              <h1 className="font-display font-semibold text-[46px] sm:text-[58px] lg:text-[68px] leading-[1.03] tracking-[-0.035em]">
                <span className="text-liquid-chrome block">See what users</span>
                <span className="text-liquid-accent block mt-1">actually sign.</span>
              </h1>

              <p className="text-base sm:text-lg text-[#A1A1A6] leading-[1.6] max-w-lg font-normal">
                Solana teams already test execution.{' '}
                <span className="text-white font-medium">IntentDiff</span> verifies at pull-request
                time that no commit hides slippage, drifts decimals, or freezes the Clear Signing
                screen.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <Link
                  href="/studio"
                  className="liquid-btn-primary rounded-full px-7 py-3.5 font-sans font-semibold text-[15px] inline-flex items-center gap-2"
                >
                  Open Studio
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/studio?tab=live"
                  className="liquid-btn-secondary rounded-full px-6 py-3.5 font-sans font-medium text-[15px] inline-flex items-center gap-2"
                >
                  <Radio className="w-4 h-4 text-[#30D158]" />
                  Inspect Live Devnet Tx
                </Link>
              </div>

              {/* Clean Minimal Tech Strip */}
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 text-xs text-[#6E6E73] font-mono">
                <span>@solana/kit 8.6</span>
                <span>·</span>
                <span>@codama/dynamic-instructions</span>
                <span>·</span>
                <span>MIT Open Source</span>
              </div>
            </motion.div>

            {/* Right: Authentic 3D Tilting iPhone Titanium Mockup with Dynamic Island */}
            <motion.div
              initial={{ opacity: 0, y: 26, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.75, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 flex flex-col items-center gap-5"
            >
              {/* iOS Segmented Control Above iPhone */}
              <div className="inline-flex p-1 rounded-full liquid-glass-pill relative">
                {(['healthy', 'blindspot'] as const).map((mode) => {
                  const active = heroMode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setHeroMode(mode)}
                      className={`relative px-5 py-2 rounded-full font-sans text-xs font-medium transition-colors cursor-pointer ${
                        active ? 'text-white' : 'text-[#A1A1A6] hover:text-white'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="iphone-mode-pill"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className={`absolute inset-0 rounded-full border ${
                            mode === 'healthy'
                              ? 'bg-white/[0.16] border-white/25'
                              : 'bg-[#FF453A]/25 border-[#FF453A]/50'
                          }`}
                        />
                      )}
                      <span className="relative z-10 flex items-center gap-2">
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            mode === 'healthy' ? 'bg-[#30D158]' : 'bg-[#FF453A]'
                          }`}
                        />
                        {mode === 'healthy' ? 'Healthy PR' : 'Blind Spot PR'}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* 3D Tilt iPhone 16 Pro Titanium Bezel */}
              <div className="w-full max-w-[390px] group/tilt">
                <TiltGlassCard
                  intensity={7}
                  glareColor={
                    isHealthy ? 'rgba(255, 255, 255, 0.16)' : 'rgba(255, 69, 58, 0.18)'
                  }
                  className="iphone-titanium-frame rounded-[50px] p-[10px] relative"
                >
                  {/* Physical Side Titanium Buttons */}
                  <div
                    aria-hidden="true"
                    className="absolute -left-[3px] top-28 w-[3px] h-10 rounded-l bg-white/25"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute -left-[3px] top-42 w-[3px] h-10 rounded-l bg-white/25"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute -right-[3px] top-36 w-[3px] h-16 rounded-r bg-white/25"
                  />

                  {/* iPhone OLED Inner Screen */}
                  <div className="rounded-[40px] bg-[#060609] overflow-hidden relative border border-white/[0.08] flex flex-col">
                    {/* Ambient Wallpaper Glow Inside Phone */}
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute -top-16 inset-x-0 h-56 blur-3xl transition-colors duration-500 ${
                        isHealthy ? 'bg-blue-500/22' : 'bg-[#FF453A]/22'
                      }`}
                    />

                    {/* iOS Status Bar + Morphing Dynamic Island */}
                    <div className="relative z-10 px-6 pt-3.5 pb-2 flex items-center justify-between text-[11px] font-semibold text-white">
                      <span>9:41</span>
                      <motion.div
                        layout
                        transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                        className={`px-3.5 py-1 rounded-full bg-black border flex items-center gap-1.5 text-[10px] font-medium ${
                          isHealthy
                            ? 'border-white/15 text-[#30D158]'
                            : 'border-[#FF453A]/55 text-[#FF453A]'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isHealthy ? 'bg-[#30D158]' : 'bg-[#FF453A] animate-pulse'
                          }`}
                        />
                        <span>{isHealthy ? 'Verified' : 'Blind Spot'}</span>
                      </motion.div>
                      <div className="flex items-center gap-1.5 text-white/85">
                        <Wifi className="w-3.5 h-3.5" />
                        <div className="w-5 h-2.5 rounded-[3px] border border-white/60 p-[1.5px] flex items-center">
                          <div className="w-full h-full bg-white rounded-[1px]" />
                        </div>
                      </div>
                    </div>

                    {/* iOS 26 Liquid Glass Signing Sheet */}
                    <div className="relative z-10 p-4 pt-3 space-y-3.5">
                      <div className="flex items-center justify-between px-1">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#A1A1A6]">
                          <Lock className="w-3 h-3" />
                          Clear Signing · sRFC 39
                        </span>
                        <span
                          className={`font-mono text-[10px] px-2.5 py-0.5 rounded-full border ${
                            isHealthy
                              ? 'border-[#30D158]/40 bg-[#30D158]/15 text-[#30D158]'
                              : 'border-[#FF453A]/50 bg-[#FF453A]/15 text-[#FF453A]'
                          }`}
                        >
                          {isHealthy ? 'EXIT 0' : 'EXIT 1'}
                        </span>
                      </div>

                      <AnimatePresence mode="wait">
                        <motion.div
                          key={heroMode}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.22 }}
                          className="liquid-glass rounded-[26px] p-4 space-y-3.5"
                        >
                          <div>
                            <div className="text-[11px] font-medium text-[#A1A1A6] mb-1">
                              Swap Exact In
                            </div>
                            <p className="font-display font-semibold text-[16px] text-white leading-snug break-words">
                              {previewText}
                            </p>
                          </div>

                          {/* iOS Grouped Inset Rows */}
                          <div className="rounded-2xl bg-black/50 border border-white/[0.08] divide-y divide-white/[0.07] text-xs">
                            <div className="px-3.5 py-2.5 flex items-center justify-between">
                              <span className="text-[#A1A1A6]">You Pay</span>
                              <span className="font-mono font-medium text-white">100 USDC</span>
                            </div>
                            <div className="px-3.5 py-2.5 flex items-center justify-between">
                              <span className="text-[#A1A1A6]">Min Receive (Tx)</span>
                              <span
                                className={`font-mono font-semibold ${
                                  isHealthy ? 'text-[#30D158]' : 'text-[#FF453A]'
                                }`}
                              >
                                {isHealthy ? '0.62 SOL' : '0.31 SOL (-50%)'}
                              </span>
                            </div>
                            <div className="px-3.5 py-2.5 flex items-center justify-between">
                              <span className="text-[#A1A1A6]">Shown on Screen</span>
                              <span
                                className={`font-mono font-medium ${
                                  isHealthy ? 'text-white' : 'text-[#FF453A]'
                                }`}
                              >
                                {isHealthy ? '0.62 SOL' : 'Omitted'}
                              </span>
                            </div>
                          </div>

                          {isHealthy ? (
                            <div className="rounded-xl bg-[#30D158]/12 border border-[#30D158]/30 px-3 py-2 flex items-center gap-2 text-[11px] text-[#B8F5C8]">
                              <ShieldCheck className="w-4 h-4 text-[#30D158] shrink-0" />
                              <span>5/5 mutation probes visible on screen.</span>
                            </div>
                          ) : (
                            <div className="rounded-xl bg-[#FF453A]/14 border border-[#FF453A]/45 px-3 py-2 flex items-start gap-2 text-[11px] text-[#FFD0CD]">
                              <AlertOctagon className="w-4 h-4 text-[#FF453A] shrink-0 mt-0.5" />
                              <span>
                                {blindSpotFinding?.explanation ??
                                  'minAmountOut halved in signed bytes while hardware prompt stayed identical.'}
                              </span>
                            </div>
                          )}
                        </motion.div>
                      </AnimatePresence>

                      {/* iOS Liquid Glass Bottom Action Bar */}
                      <div className="grid grid-cols-2 gap-2.5 pt-0.5">
                        <Link
                          href="/studio"
                          className="py-2.5 rounded-full bg-white/[0.08] border border-white/14 text-center text-xs font-medium text-white hover:bg-white/[0.14] transition-colors"
                        >
                          Inspect Diff
                        </Link>
                        <Link
                          href="/studio?tab=lab"
                          className="py-2.5 rounded-full bg-white text-black text-center text-xs font-semibold hover:bg-white/90 transition-colors"
                        >
                          Mutate Live
                        </Link>
                      </div>

                      {/* iPhone Home Indicator */}
                      <div className="flex justify-center pt-1 pb-0.5">
                        <div className="w-28 h-1 rounded-full bg-white/30" />
                      </div>
                    </div>
                  </div>
                </TiltGlassCard>
              </div>
            </motion.div>
          </div>
        </section>

        {/* ON-CHAIN PROOF STRIP — Minimal Apple Metrics */}
        <section id="live-proof" className="max-w-6xl mx-auto px-4 sm:px-6 pb-20 sm:pb-28">
          <Reveal>
            <div className="liquid-glass rounded-[32px] p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:divide-x lg:divide-white/10">
              <div className="space-y-1.5">
                <div className="text-xs font-medium text-[#A1A1A6]">Devnet Anchor Program</div>
                <div className="font-display font-semibold text-2xl text-white">Live On-Chain</div>
                <a
                  href={
                    devnet?.explorerUrl ??
                    'https://explorer.solana.com/address/A1s6upNL9nMgTxYTUhUzJWvXQ3dvybDBqG4xEisTxsP7?cluster=devnet'
                  }
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-mono text-xs text-blue-300 hover:text-white transition-colors"
                >
                  {truncateAddress(
                    devnet?.programId ?? 'A1s6upNL9nMgTxYTUhUzJWvXQ3dvybDBqG4xEisTxsP7',
                    6,
                    6,
                  )}
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </div>

              <div className="space-y-1.5 lg:pl-6">
                <div className="text-xs font-medium text-[#A1A1A6]">Verified Swap Proof</div>
                <div className="font-display font-semibold text-2xl text-white">100 USDC → 0.62 SOL</div>
                <Link
                  href="/studio?tab=live"
                  className="inline-flex items-center gap-1 text-xs text-blue-300 hover:text-white transition-colors"
                >
                  Audit live Devnet tx
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="space-y-1.5 lg:pl-6">
                <div className="text-xs font-medium text-[#A1A1A6]">Real-World Stake Guard</div>
                <div className="font-display font-semibold text-2xl text-white">Clock Sysvar Catch</div>
                <p className="text-xs text-[#A1A1A6]">Blocks legacy 5-account layout drift</p>
              </div>

              <div className="space-y-1.5 lg:pl-6">
                <div className="text-xs font-medium text-[#A1A1A6]">Automated Verification</div>
                <div className="font-display font-semibold text-2xl text-white">24 / 24 Passing</div>
                <p className="text-xs text-[#A1A1A6]">+ 3 Rust Anchor unit tests</p>
              </div>
            </div>
          </Reveal>
        </section>

        {/* APPLE-STYLE VISUAL BENTO GRID (Mini UI Previews, Zero Icon-Box Slop) */}
        <section id="capabilities" className="max-w-6xl mx-auto px-4 sm:px-6 pb-20 sm:pb-28">
          <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div className="space-y-2">
              <div className="text-xs font-medium text-[#A1A1A6]">Architecture</div>
              <h2 className="font-display font-semibold text-3xl sm:text-5xl tracking-[-0.03em] text-liquid-chrome">
                Four engines. Zero blind spots.
              </h2>
            </div>
            <Link
              href="/studio"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-300 hover:text-white transition-colors shrink-0"
            >
              Open Studio
              <ArrowRight className="w-4 h-4" />
            </Link>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            {/* Bento 1 — 7 cols with mini 3-layer flow visual */}
            <Reveal delay={0.04} className="md:col-span-7 group/tilt">
              <Link href="/studio?tab=inspector" className="block h-full">
                <TiltGlassCard
                  intensity={4}
                  className="liquid-glass rounded-[32px] p-7 sm:p-8 h-full flex flex-col justify-between gap-7 hover:border-white/30 transition-colors"
                >
                  <div className="space-y-2.5">
                    <h3 className="font-display font-semibold text-2xl sm:text-[28px] text-white tracking-[-0.025em]">
                      Three-Layer Clear Signing Diff
                    </h3>
                    <p className="text-sm sm:text-[15px] text-[#A1A1A6] leading-relaxed max-w-lg">
                      Compares User Intent, compiled unsigned Solana wire bytes, and live Codama
                      sRFC 39 previews side-by-side so you immediately know whether drift came from
                      the builder or the IDL.
                    </p>
                  </div>

                  {/* Mini Visual UI Widget */}
                  <div className="grid grid-cols-3 gap-2.5 font-mono text-xs">
                    {[
                      { step: '01', label: 'Intent', ok: true },
                      { step: '02', label: 'Wire Bytes', ok: true },
                      { step: '03', label: 'Screen', ok: true },
                    ].map((layer) => (
                      <div
                        key={layer.step}
                        className="rounded-2xl bg-black/50 border border-white/10 p-3.5 flex items-center justify-between"
                      >
                        <div>
                          <div className="text-[10px] text-[#6E6E73]">{layer.step}</div>
                          <div className="text-white font-medium mt-0.5">{layer.label}</div>
                        </div>
                        <CheckCircle2 className="w-4 h-4 text-[#30D158] shrink-0" />
                      </div>
                    ))}
                  </div>
                </TiltGlassCard>
              </Link>
            </Reveal>

            {/* Bento 2 — 5 cols with mini iOS toggle visual */}
            <Reveal delay={0.08} className="md:col-span-5 group/tilt">
              <Link href="/studio?tab=lab" className="block h-full">
                <TiltGlassCard
                  intensity={4}
                  glareColor="rgba(255, 69, 58, 0.14)"
                  className="liquid-glass rounded-[32px] p-7 sm:p-8 h-full flex flex-col justify-between gap-7 hover:border-[#FF453A]/45 transition-colors"
                >
                  <div className="space-y-2.5">
                    <h3 className="font-display font-semibold text-2xl sm:text-[28px] text-white tracking-[-0.025em]">
                      Blind-Spot Mutation Lab
                    </h3>
                    <p className="text-sm sm:text-[15px] text-[#A1A1A6] leading-relaxed">
                      Mutates <code className="font-mono text-white">minAmountOut</code> or injects{' '}
                      <code className="font-mono text-[#FF453A]">skip: &quot;always&quot;</code>. If
                      bytes change while the screen stays frozen, CI fails immediately.
                    </p>
                  </div>

                  <div className="rounded-2xl bg-black/55 border border-[#FF453A]/35 p-4 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-mono text-xs text-white font-medium">
                        minAmountOut -50%
                      </div>
                      <div className="font-mono text-[11px] text-[#FF453A] mt-0.5">
                        0.62 SOL → 0.31 SOL · Hidden
                      </div>
                    </div>
                    <div className="w-11 h-6 rounded-full bg-[#FF453A]/35 border border-[#FF453A]/60 p-0.5 flex justify-end items-center shrink-0">
                      <div className="w-4.5 h-4.5 rounded-full bg-white shadow" />
                    </div>
                  </div>
                </TiltGlassCard>
              </Link>
            </Reveal>

            {/* Bento 3 — 5 cols with mini 5→1 collapse visual */}
            <Reveal delay={0.12} className="md:col-span-5 group/tilt">
              <Link href="/studio?tab=srfc41" className="block h-full">
                <TiltGlassCard
                  intensity={4}
                  className="liquid-glass rounded-[32px] p-7 sm:p-8 h-full flex flex-col justify-between gap-7 hover:border-white/30 transition-colors"
                >
                  <div className="space-y-2.5">
                    <h3 className="font-display font-semibold text-2xl sm:text-[28px] text-white tracking-[-0.025em]">
                      sRFC 41 Flow Collapse
                    </h3>
                    <p className="text-sm sm:text-[15px] text-[#A1A1A6] leading-relaxed">
                      Strips ComputeBudget &amp; ATA scaffolding to collapse 5 raw instructions into
                      1 clear net intent — halting on hidden approvals or drains.
                    </p>
                  </div>

                  <div className="rounded-2xl bg-black/50 border border-white/10 p-4 flex items-center justify-between font-mono text-xs">
                    <span className="px-3 py-1.5 rounded-xl bg-white/[0.06] text-[#A1A1A6]">
                      5 Raw IXs
                    </span>
                    <ArrowRight className="w-4 h-4 text-[#6E6E73]" />
                    <span className="px-3 py-1.5 rounded-xl bg-[#30D158]/15 border border-[#30D158]/35 text-[#30D158] font-medium">
                      1 Net Intent
                    </span>
                  </div>
                </TiltGlassCard>
              </Link>
            </Reveal>

            {/* Bento 4 — 7 cols with mini live RPC pill */}
            <Reveal delay={0.16} className="md:col-span-7 group/tilt">
              <Link href="/studio?tab=live" className="block h-full">
                <TiltGlassCard
                  intensity={4}
                  className="liquid-glass rounded-[32px] p-7 sm:p-8 h-full flex flex-col justify-between gap-7 hover:border-white/30 transition-colors"
                >
                  <div className="space-y-2.5">
                    <h3 className="font-display font-semibold text-2xl sm:text-[28px] text-white tracking-[-0.025em]">
                      Live Solana Devnet &amp; Mainnet Auditor
                    </h3>
                    <p className="text-sm sm:text-[15px] text-[#A1A1A6] leading-relaxed max-w-lg">
                      Paste any real Base58 transaction signature. IntentDiff fetches raw wire bytes
                      over JSON-RPC, guards unsafe Stake layouts &amp; v0 ALTs, and renders Codama
                      live.
                    </p>
                  </div>

                  <div className="rounded-2xl bg-black/50 border border-white/10 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 font-mono text-xs">
                    <div className="flex items-center gap-2.5">
                      <span className="w-2 h-2 rounded-full bg-[#30D158]" />
                      <span className="text-white">4tiJr5Fntv…kJpuT6</span>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-[#30D158]">
                      <Check className="w-3.5 h-3.5" />
                      CLEAR SIGNED · DEVNET
                    </span>
                  </div>
                </TiltGlassCard>
              </Link>
            </Reveal>
          </div>
        </section>

        {/* MACOS TAHOE LIQUID GLASS WINDOW — GITHUB CI GATE */}
        <section id="ci-gate" className="max-w-5xl mx-auto px-4 sm:px-6 pb-20 sm:pb-28">
          <Reveal>
            <div className="text-center max-w-2xl mx-auto space-y-3 mb-10">
              <div className="text-xs font-medium text-[#A1A1A6]">GitHub Actions Gate</div>
              <h2 className="font-display font-semibold text-3xl sm:text-5xl tracking-[-0.03em] text-liquid-chrome">
                Block blind-signing bugs before merge.
              </h2>
              <p className="text-sm sm:text-base text-[#A1A1A6] leading-relaxed">
                Drop our composite Action into any Solana repository. Every pull request gets a
                deterministic Clear Signing report and exit code.
              </p>
            </div>

            {/* Authentic macOS Tahoe Window Chrome */}
            <div className="liquid-glass rounded-[28px] overflow-hidden">
              {/* macOS Window Titlebar */}
              <div className="relative flex items-center justify-between px-5 py-4 border-b border-white/10 bg-white/[0.03]">
                <div className="flex items-center gap-2 z-10">
                  <span className="w-3 h-3 rounded-full bg-[#FF5F56] border border-[#E0443E]" />
                  <span className="w-3 h-3 rounded-full bg-[#FFBD2E] border border-[#DEA123]" />
                  <span className="w-3 h-3 rounded-full bg-[#27C93F] border border-[#1AAB29]" />
                </div>

                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <span className="inline-flex items-center gap-2 font-mono text-xs text-[#D1D1D6]">
                    <Terminal className="w-3.5 h-3.5 text-[#A1A1A6]" />
                    intentdiff-studio — PR #14 Verification
                  </span>
                </div>

                <span className="z-10 font-mono text-[11px] px-3 py-1 rounded-full bg-[#FF453A]/18 border border-[#FF453A]/45 text-[#FF453A]">
                  FAIL · EXIT 1
                </span>
              </div>

              {/* Window Body */}
              <div className="p-6 sm:p-8 bg-[#050507]/85 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 text-white font-display font-semibold text-lg">
                    <ShieldAlert className="w-5 h-5 text-[#FF453A] shrink-0" />
                    <span>Swap Blind-Spot Regression Detected</span>
                  </div>
                  <Link
                    href="/studio?tab=custom"
                    className="liquid-btn-secondary rounded-full px-4 py-2 text-xs font-medium inline-flex items-center gap-1.5"
                  >
                    Open IDL &amp; PR Studio
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="rounded-2xl border border-white/10 overflow-hidden font-mono text-xs sm:text-[13px]">
                  <div className="grid grid-cols-3 bg-white/[0.04] px-4 py-3 text-[11px] uppercase tracking-wider text-[#A1A1A6]">
                    <span>Layer</span>
                    <span>Verdict</span>
                    <span>Finding</span>
                  </div>
                  <div className="divide-y divide-white/[0.07]">
                    <div className="grid grid-cols-3 px-4 py-3.5">
                      <span className="text-white">01 Message</span>
                      <span className="text-[#30D158]">PASS</span>
                      <span className="text-[#A1A1A6]">Compiled bytes valid</span>
                    </div>
                    <div className="grid grid-cols-3 px-4 py-3.5">
                      <span className="text-white">02 Preview</span>
                      <span className="text-[#FF453A]">FAIL</span>
                      <span className="text-[#FFD0CD]">minAmountOut omitted</span>
                    </div>
                    <div className="grid grid-cols-3 px-4 py-3.5 bg-[#FF453A]/[0.08]">
                      <span className="text-white">03 Mutate</span>
                      <span className="text-[#FF453A] font-semibold">BLIND_SPOT</span>
                      <span className="text-[#FFD0CD]">0.62 → 0.31 SOL invisible</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </section>

        {/* FINAL CTA */}
        <section className="max-w-4xl mx-auto px-4 sm:px-6 pb-24 text-center">
          <Reveal>
            <div className="liquid-glass rounded-[36px] p-10 sm:p-16 space-y-5">
              <h2 className="font-display font-semibold text-3xl sm:text-5xl tracking-[-0.03em] text-liquid-chrome">
                Verify every byte before your users sign.
              </h2>
              <p className="text-base text-[#A1A1A6] max-w-lg mx-auto leading-relaxed">
                Zero wallet connection required. Inspect all 5 presets, run live mutations, or
                audit Solana Devnet transactions in one click.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3.5 pt-3">
                <Link
                  href="/studio"
                  className="liquid-btn-primary rounded-full px-8 py-3.5 font-sans font-semibold text-[15px] inline-flex items-center gap-2"
                >
                  Launch App
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/studio?tab=lab"
                  className="liquid-btn-secondary rounded-full px-6 py-3.5 font-sans font-medium text-[15px] inline-flex items-center gap-2"
                >
                  Try Mutation Lab
                </Link>
              </div>
            </div>
          </Reveal>
        </section>
      </main>

      {/* Minimal Apple Footer */}
      <footer className="relative z-10 border-t border-white/10 bg-black/60 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#6E6E73]">
          <div className="flex items-center gap-2 text-[#A1A1A6]">
            <span className="w-2 h-2 rounded-full bg-[#30D158]" />
            <span>IntentDiff Studio · Solana Clear Signing Conformance</span>
          </div>
          <div className="flex items-center gap-5">
            <Link href="/studio" className="hover:text-white transition-colors">
              Studio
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
