'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertOctagon,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Cpu,
  FileCode2,
  FlaskConical,
  GitMerge,
  GitPullRequest,
  Layers,
  Lock,
  Radio,
  ScanLine,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Terminal,
} from 'lucide-react';
import type { PresetsApiResponse } from '@/lib/types';
import { truncateAddress } from '@/lib/format';
import { CausticMeshCanvas, Reveal, TiltGlassCard } from './LiquidMotion';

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

  return (
    <div className="min-h-screen bg-liquid-canvas bg-grain relative overflow-x-clip flex flex-col">
      {/* 60fps 3D Wireframe Geometric Prism + Floating Caustic Particles */}
      <CausticMeshCanvas />

      {/* Ambient Liquid Caustic Orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-0"
      >
        <div className="animate-orb-slow absolute -top-32 -left-24 w-[520px] h-[520px] rounded-full bg-emerald-500/14 blur-[130px]" />
        <div className="animate-orb-reverse absolute top-20 -right-28 w-[480px] h-[480px] rounded-full bg-sky-400/14 blur-[130px]" />
        <div className="animate-orb-slow absolute bottom-0 left-1/3 w-[420px] h-[420px] rounded-full bg-teal-400/9 blur-[140px]" />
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
            <div className="w-9 h-9 rounded-full liquid-glass-pill flex items-center justify-center shrink-0 relative">
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_14px_rgba(52,211,153,0.9)] group-hover:scale-110 transition-transform" />
            </div>
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="font-display font-bold tracking-[-0.02em] text-lg text-white">
                IntentDiff
              </span>
              <span className="hidden sm:inline font-mono text-[11px] uppercase tracking-[0.12em] px-2.5 py-1 rounded-full border border-emerald-400/30 bg-emerald-400/10 text-emerald-300">
                sRFC 39 · 41
              </span>
            </div>
          </Link>

          {/* Center Nav */}
          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-1.5 font-sans text-sm font-medium text-[#CBD5E1]"
          >
            <a
              href="#capabilities"
              className="px-4 py-2 rounded-full hover:text-white hover:bg-white/[0.07] transition-colors"
            >
              Capabilities
            </a>
            <a
              href="#live-proof"
              className="px-4 py-2 rounded-full hover:text-white hover:bg-white/[0.07] transition-colors"
            >
              On-Chain Proof
            </a>
            <a
              href="#ci-gate"
              className="px-4 py-2 rounded-full hover:text-white hover:bg-white/[0.07] transition-colors"
            >
              CI Gate
            </a>
            <Link
              href="/studio?tab=live"
              className="px-4 py-2 rounded-full hover:text-white hover:bg-white/[0.07] transition-colors inline-flex items-center gap-2"
            >
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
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
                className="hidden lg:inline-flex items-center gap-2 px-3.5 py-2 rounded-full liquid-glass-pill font-mono text-xs text-[#CBD5E1] hover:text-emerald-300 transition-colors"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span>Devnet {truncateAddress(devnet.programId, 4, 4)}</span>
                <ArrowUpRight className="w-3.5 h-3.5 opacity-75" />
              </a>
            )}
            <Link
              href="/studio"
              className="liquid-btn-primary rounded-full px-5 py-2.5 font-sans font-semibold text-sm inline-flex items-center gap-2"
            >
              Launch App
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </motion.header>

      <main className="relative z-10 flex-1 pt-24 sm:pt-28">
        {/* HERO SECTION */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 sm:pt-14 pb-18 sm:pb-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            {/* Left Copy */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 space-y-6"
            >
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full liquid-glass-pill font-mono text-[11px] text-emerald-300">
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                <span>SOLANA CLEAR SIGNING CI · LIVE ON DEVNET</span>
              </div>

              <h1 className="font-display font-bold text-[42px] sm:text-[54px] lg:text-[62px] leading-[1.06] tracking-[-0.03em]">
                <span className="text-liquid-chrome block">See What Users</span>
                <span className="text-liquid-emerald block mt-1">Actually Sign.</span>
              </h1>

              <p className="text-[15px] sm:text-[17px] text-[#94A3B8] leading-[1.65] max-w-xl font-normal">
                Solana dApps already test that transactions execute.{' '}
                <strong className="text-white font-semibold">IntentDiff</strong> proves at PR time
                that no commit hides slippage, drifts token decimals, or diverges from user intent
                on the Clear Signing screen.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link
                  href="/studio"
                  className="liquid-btn-primary rounded-full px-7 py-3.5 font-sans font-semibold text-sm inline-flex items-center gap-2"
                >
                  Launch Studio
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/studio?tab=live"
                  className="liquid-btn-secondary rounded-full px-6 py-3.5 font-sans font-medium text-sm inline-flex items-center gap-2"
                >
                  <Radio className="w-4 h-4 text-emerald-400" />
                  Inspect Live Devnet Tx
                </Link>
              </div>

              {/* Trust / Proof Mini Strip */}
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 pt-3 font-mono text-[11px] text-[#8B98AB]">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  @solana/kit@8.6.0
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  Codama sRFC 39 / 41
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  MIT Open Source
                </span>
              </div>
            </motion.div>

            {/* Right Interactive 3D Tilt Liquid Glass Hardware Preview */}
            <motion.div
              initial={{ opacity: 0, y: 28, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.75, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 group/tilt"
            >
              <TiltGlassCard
                intensity={7}
                glareColor={
                  heroMode === 'blindspot'
                    ? 'rgba(239, 68, 68, 0.16)'
                    : 'rgba(52, 211, 153, 0.16)'
                }
                className={`liquid-glass rounded-[30px] p-5 sm:p-6 space-y-4 transition-colors duration-300 ${
                  heroMode === 'blindspot' ? 'border-red-400/50 animate-blindspot' : ''
                }`}
              >
                {/* Interactive Spring Pill Mode Switcher */}
                <div className="flex flex-wrap items-center justify-between gap-2 relative z-10">
                  <div className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#94A3B8]">
                    <Cpu className="w-3.5 h-3.5 text-sky-400" />
                    <span>3D HARDWARE SIGNER PREVIEW</span>
                  </div>

                  <div className="inline-flex p-1 rounded-full bg-black/50 border border-white/10 relative">
                    {(['healthy', 'blindspot'] as const).map((mode) => {
                      const active = heroMode === mode;
                      return (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setHeroMode(mode)}
                          className={`relative px-3.5 py-1 rounded-full font-mono text-[11px] transition-colors cursor-pointer ${
                            active
                              ? mode === 'healthy'
                                ? 'text-emerald-200'
                                : 'text-red-200'
                              : 'text-[#8B98AB] hover:text-white'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="hero-mode-pill"
                              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                              className={`absolute inset-0 rounded-full border ${
                                mode === 'healthy'
                                  ? 'bg-emerald-500/20 border-emerald-400/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]'
                                  : 'bg-red-500/20 border-red-400/50 shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]'
                              }`}
                            />
                          )}
                          <span className="relative z-10">
                            {mode === 'healthy' ? 'Healthy PR' : 'Blind Spot PR'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Layer 01 + Layer 02 Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 relative z-10">
                  <div className="rounded-2xl liquid-well p-3.5">
                    <div className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#64748B] mb-1">
                      01 · USER INTENT
                    </div>
                    <div className="font-mono text-xs text-white font-semibold">
                      100 USDC → min 0.62 SOL
                    </div>
                    <div className="font-mono text-[10px] text-[#94A3B8] mt-1">
                      Expected: 620,000,000 lamports
                    </div>
                  </div>

                  <div className="rounded-2xl liquid-well p-3.5">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#64748B]">
                        02 · MUTATED TX BYTES
                      </span>
                      <span
                        className={`font-mono text-[9px] px-2 py-0.5 rounded-full border ${
                          heroMode === 'healthy'
                            ? 'text-emerald-300 border-emerald-400/35 bg-emerald-500/10'
                            : 'text-red-300 border-red-400/40 bg-red-500/15'
                        }`}
                      >
                        {heroMode === 'healthy' ? 'EXACT MATCH' : '-50% MIN OUT'}
                      </span>
                    </div>
                    <div className="font-mono text-xs text-white font-semibold">
                      {heroMode === 'healthy'
                        ? 'minAmountOut = 0.62 SOL'
                        : 'minAmountOut = 0.31 SOL'}
                    </div>
                    <div className="font-mono text-[10px] text-[#94A3B8] mt-1">
                      {heroMode === 'healthy'
                        ? 'Wire bytes match Codama preview'
                        : 'Bytes halved while IDL skips field'}
                    </div>
                  </div>
                </div>

                {/* Layer 03: Recessed 3D Hardware OLED Screen with AnimatePresence */}
                <div className="rounded-[22px] bg-[#04060A]/90 border border-white/12 overflow-hidden relative z-10 shadow-[inset_0_2px_18px_rgba(0,0,0,0.85)]">
                  <div className="px-4 py-2.5 border-b border-white/10 bg-white/[0.03] flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#94A3B8]">
                      <Lock className="w-3 h-3 text-emerald-400" />
                      03 · CODAMA CLEAR SIGNING SCREEN
                    </span>
                    <span
                      className={`font-mono text-[10px] uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
                        heroMode === 'healthy'
                          ? 'text-emerald-300 border-emerald-400/35 bg-emerald-500/12'
                          : 'text-red-300 border-red-400/45 bg-red-500/15'
                      }`}
                    >
                      {heroMode === 'healthy' ? 'PASS · EXIT 0' : 'BLIND SPOT · EXIT 1'}
                    </span>
                  </div>

                  <AnimatePresence mode="wait">
                    <motion.div
                      key={heroMode}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.22 }}
                      className="p-4 sm:p-5 hardware-scanlines space-y-3.5"
                    >
                      <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#64748B]">
                        Swap Exact In · @codama/dynamic-instructions@1.0.0
                      </div>
                      <p className="font-display font-semibold text-[17px] sm:text-[19px] text-white leading-snug break-words">
                        {previewText}
                      </p>

                      {heroMode === 'healthy' ? (
                        <div className="rounded-xl bg-emerald-500/[0.08] border border-emerald-400/30 px-3.5 py-2.5 flex items-start gap-2.5">
                          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                          <div className="font-mono text-[11px] text-emerald-200 leading-relaxed">
                            All 5 mutation probes visibly updated the hardware preview. Zero
                            blind spots detected.
                          </div>
                        </div>
                      ) : (
                        <div className="rounded-xl bg-red-500/[0.12] border border-red-400/45 px-3.5 py-2.5 flex items-start gap-2.5">
                          <AlertOctagon className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                          <div className="font-mono text-[11px] text-red-200 leading-relaxed">
                            <strong className="text-red-300">WYSIWYS VIOLATION:</strong>{' '}
                            {blindSpotFinding?.explanation ??
                              'minAmountOut dropped from 0.62 SOL to 0.31 SOL in the signed message, yet the Clear Signing screen stayed identical.'}
                          </div>
                        </div>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* Bottom Action Strip */}
                <div className="flex items-center justify-between gap-3 pt-1 relative z-10">
                  <span className="font-mono text-[10px] text-[#64748B]">
                    Hover to tilt in 3D · Live engine output
                  </span>
                  <Link
                    href={heroMode === 'healthy' ? '/studio' : '/studio?tab=lab'}
                    className="inline-flex items-center gap-1.5 font-mono text-[11px] text-emerald-300 hover:text-emerald-200 transition-colors"
                  >
                    {heroMode === 'healthy' ? 'Open Full Diff' : 'Mutate in Live Lab'}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </TiltGlassCard>
            </motion.div>
          </div>
        </section>

        {/* ON-CHAIN PROOF RIBBON */}
        <section id="live-proof" className="max-w-6xl mx-auto px-4 sm:px-6 pb-20 sm:pb-28">
          <Reveal>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="group/tilt">
                <TiltGlassCard intensity={5} className="liquid-glass rounded-2xl p-5 space-y-2 h-full">
                  <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#64748B]">
                    DEVNET ANCHOR PROGRAM
                  </div>
                  <div className="font-display font-bold text-xl text-white">
                    Live On-Chain
                  </div>
                  <a
                    href={
                      devnet?.explorerUrl ??
                      'https://explorer.solana.com/address/A1s6upNL9nMgTxYTUhUzJWvXQ3dvybDBqG4xEisTxsP7?cluster=devnet'
                    }
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-[11px] text-emerald-300 hover:text-emerald-200"
                  >
                    {truncateAddress(
                      devnet?.programId ?? 'A1s6upNL9nMgTxYTUhUzJWvXQ3dvybDBqG4xEisTxsP7',
                      6,
                      6,
                    )}
                    <ArrowUpRight className="w-3 h-3" />
                  </a>
                </TiltGlassCard>
              </div>

              <div className="group/tilt">
                <TiltGlassCard intensity={5} className="liquid-glass rounded-2xl p-5 space-y-2 h-full">
                  <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#64748B]">
                    VERIFIED SWAP PROOF
                  </div>
                  <div className="font-display font-bold text-xl text-white">
                    100 USDC → 0.62 SOL
                  </div>
                  <Link
                    href="/studio?tab=live"
                    className="inline-flex items-center gap-1 font-mono text-[11px] text-sky-300 hover:text-sky-200"
                  >
                    Audit live Devnet sig
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </TiltGlassCard>
              </div>

              <div className="group/tilt">
                <TiltGlassCard intensity={5} className="liquid-glass rounded-2xl p-5 space-y-2 h-full">
                  <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#64748B]">
                    REAL-WORLD STAKE GUARD
                  </div>
                  <div className="font-display font-bold text-xl text-amber-300">
                    Clock Sysvar Catch
                  </div>
                  <p className="font-mono text-[11px] text-[#94A3B8]">
                    Blocks legacy 5-account layout drift
                  </p>
                </TiltGlassCard>
              </div>

              <div className="group/tilt">
                <TiltGlassCard intensity={5} className="liquid-glass rounded-2xl p-5 space-y-2 h-full">
                  <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#64748B]">
                    AUTOMATED TEST SUITE
                  </div>
                  <div className="font-display font-bold text-xl text-white">
                    24 / 24 Passing
                  </div>
                  <p className="font-mono text-[11px] text-[#94A3B8]">
                    + 3 Rust Anchor unit tests
                  </p>
                </TiltGlassCard>
              </div>
            </div>
          </Reveal>
        </section>

        {/* CAPABILITIES BENTO GRID */}
        <section id="capabilities" className="max-w-6xl mx-auto px-4 sm:px-6 pb-20 sm:pb-28">
          <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div className="space-y-2.5">
              <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-emerald-400">
                ARCHITECTURE
              </div>
              <h2 className="font-display font-bold text-3xl sm:text-4xl tracking-[-0.025em] text-liquid-chrome">
                Four Verification Engines. One Glass Surface.
              </h2>
            </div>
            <Link
              href="/studio"
              className="inline-flex items-center gap-1.5 font-mono text-xs text-emerald-300 hover:text-emerald-200 shrink-0"
            >
              Explore all views in Studio
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            {/* Bento 1 — Large 7 cols */}
            <Reveal delay={0.04} className="md:col-span-7 group/tilt">
              <Link href="/studio?tab=inspector" className="block h-full">
                <TiltGlassCard
                  intensity={5}
                  className="liquid-glass rounded-[28px] p-6 sm:p-7 h-full flex flex-col justify-between gap-6 hover:border-emerald-400/40 transition-colors"
                >
                  <div className="space-y-3">
                    <div className="w-11 h-11 rounded-2xl liquid-glass-pill flex items-center justify-center text-emerald-300">
                      <ScanLine className="w-5 h-5" />
                    </div>
                    <h3 className="font-display font-bold text-2xl text-white tracking-[-0.02em]">
                      Three-Layer Clear Signing Diff
                    </h3>
                    <p className="text-sm text-[#94A3B8] leading-relaxed max-w-xl">
                      Compares User Intent, compiled unsigned Solana wire bytes (HEX / Base64),
                      and live Codama sRFC 39 hardware previews side-by-side — pinpointing whether
                      drift came from the transaction builder or the IDL.
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-4 border-t border-white/10 font-mono text-xs text-emerald-300">
                    <span>5 Live Presets · Swap &amp; Stake Withdraw</span>
                    <ArrowRight className="w-4 h-4 group-hover/tilt:translate-x-1 transition-transform" />
                  </div>
                </TiltGlassCard>
              </Link>
            </Reveal>

            {/* Bento 2 — 5 cols */}
            <Reveal delay={0.08} className="md:col-span-5 group/tilt">
              <Link href="/studio?tab=lab" className="block h-full">
                <TiltGlassCard
                  intensity={5}
                  glareColor="rgba(239, 68, 68, 0.14)"
                  className="liquid-glass rounded-[28px] p-6 sm:p-7 h-full flex flex-col justify-between gap-6 hover:border-red-400/40 transition-colors"
                >
                  <div className="space-y-3">
                    <div className="w-11 h-11 rounded-2xl liquid-glass-pill flex items-center justify-center text-red-300">
                      <FlaskConical className="w-5 h-5" />
                    </div>
                    <h3 className="font-display font-bold text-2xl text-white tracking-[-0.02em]">
                      Blind-Spot Mutation Lab
                    </h3>
                    <p className="text-sm text-[#94A3B8] leading-relaxed">
                      Mutates <code className="font-mono text-white">minAmountOut</code>, swaps
                      recipients, corrupts decimals, or injects{' '}
                      <code className="font-mono text-red-300">skip: &quot;always&quot;</code>. If
                      bytes change while the screen stays frozen, CI fails with Exit 1.
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-4 border-t border-white/10 font-mono text-xs text-red-300">
                    <span>Interactive Oscilloscope</span>
                    <ArrowRight className="w-4 h-4 group-hover/tilt:translate-x-1 transition-transform" />
                  </div>
                </TiltGlassCard>
              </Link>
            </Reveal>

            {/* Bento 3 — 5 cols */}
            <Reveal delay={0.12} className="md:col-span-5 group/tilt">
              <Link href="/studio?tab=srfc41" className="block h-full">
                <TiltGlassCard
                  intensity={5}
                  glareColor="rgba(56, 189, 248, 0.14)"
                  className="liquid-glass rounded-[28px] p-6 sm:p-7 h-full flex flex-col justify-between gap-6 hover:border-sky-400/40 transition-colors"
                >
                  <div className="space-y-3">
                    <div className="w-11 h-11 rounded-2xl liquid-glass-pill flex items-center justify-center text-sky-300">
                      <GitMerge className="w-5 h-5" />
                    </div>
                    <h3 className="font-display font-bold text-2xl text-white tracking-[-0.02em]">
                      sRFC 41 5-to-1 Flow Collapse
                    </h3>
                    <p className="text-sm text-[#94A3B8] leading-relaxed">
                      Strips ComputeBudget &amp; ATA scaffolding to reduce 5 raw instructions into
                      1 auditable net intent — halting immediately on unplanned approve or drain
                      instructions.
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-4 border-t border-white/10 font-mono text-xs text-sky-300">
                    <span>Meta-Intent Reducer</span>
                    <ArrowRight className="w-4 h-4 group-hover/tilt:translate-x-1 transition-transform" />
                  </div>
                </TiltGlassCard>
              </Link>
            </Reveal>

            {/* Bento 4 — Large 7 cols */}
            <Reveal delay={0.16} className="md:col-span-7 group/tilt">
              <Link href="/studio?tab=live" className="block h-full">
                <TiltGlassCard
                  intensity={5}
                  className="liquid-glass rounded-[28px] p-6 sm:p-7 h-full flex flex-col justify-between gap-6 hover:border-emerald-400/40 transition-colors"
                >
                  <div className="space-y-3">
                    <div className="w-11 h-11 rounded-2xl liquid-glass-pill flex items-center justify-center text-emerald-300">
                      <Radio className="w-5 h-5" />
                    </div>
                    <h3 className="font-display font-bold text-2xl text-white tracking-[-0.02em]">
                      Live Solana Devnet &amp; Mainnet Auditor
                    </h3>
                    <p className="text-sm text-[#94A3B8] leading-relaxed max-w-xl">
                      Paste any real Base58 Solana transaction signature. IntentDiff fetches raw
                      wire bytes over JSON-RPC, guards legacy Stake Clock sysvar layouts &amp;
                      unresolved v0 ALTs, and renders Codama Clear Signing live.
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-4 border-t border-white/10 font-mono text-xs text-emerald-300">
                    <span>1-Click Live Devnet Samples Ready</span>
                    <ArrowRight className="w-4 h-4 group-hover/tilt:translate-x-1 transition-transform" />
                  </div>
                </TiltGlassCard>
              </Link>
            </Reveal>
          </div>
        </section>

        {/* GITHUB CI GATE SECTION */}
        <section id="ci-gate" className="max-w-6xl mx-auto px-4 sm:px-6 pb-20 sm:pb-28">
          <Reveal>
            <div className="liquid-glass rounded-[32px] p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-5 space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full liquid-glass-pill font-mono text-[10px] uppercase tracking-[0.14em] text-sky-300">
                  <GitPullRequest className="w-3.5 h-3.5" />
                  GITHUB ACTIONS GATE
                </div>
                <h2 className="font-display font-bold text-3xl text-white leading-tight tracking-[-0.02em]">
                  Block Silent Blind-Signing Regressions Before Merge.
                </h2>
                <p className="text-sm text-[#94A3B8] leading-relaxed">
                  Drop our composite GitHub Action into any Solana repo. Every pull request gets an
                  automated Clear Signing diff table, mutation coverage report, and deterministic
                  exit code.
                </p>
                <div className="pt-2">
                  <Link
                    href="/studio?tab=custom"
                    className="liquid-btn-secondary rounded-full px-5 py-2.5 font-sans font-medium text-xs inline-flex items-center gap-2"
                  >
                    <FileCode2 className="w-4 h-4 text-emerald-400" />
                    Test Custom IDL &amp; PR Markdown
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-7 rounded-2xl bg-[#04060A]/90 border border-white/12 overflow-hidden shadow-[0_24px_60px_-20px_rgba(0,0,0,0.9)]">
                <div className="px-4 py-3 border-b border-white/10 bg-white/[0.03] flex items-center justify-between font-mono text-[11px]">
                  <span className="inline-flex items-center gap-2 text-white">
                    <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                    intentdiff-studio · PR #14 Check
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-red-500/15 border border-red-400/40 text-red-300 text-[10px]">
                    FAIL · EXIT 1
                  </span>
                </div>
                <div className="p-4 sm:p-5 font-mono text-[11px] sm:text-xs space-y-3 text-[#CBD5E1]">
                  <div className="text-white font-semibold flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 text-red-400 shrink-0" />
                    IntentDiff Clear Signing Report — Swap Blind-Spot Regression
                  </div>
                  <div className="rounded-xl border border-white/10 overflow-hidden">
                    <div className="grid grid-cols-3 bg-white/[0.04] px-3.5 py-2 text-[10px] uppercase text-[#64748B]">
                      <span>Layer</span>
                      <span>Status</span>
                      <span>Finding</span>
                    </div>
                    <div className="divide-y divide-white/[0.06]">
                      <div className="grid grid-cols-3 px-3.5 py-2.5">
                        <span>01 Message</span>
                        <span className="text-emerald-400">PASS</span>
                        <span className="text-[#94A3B8]">Bytes valid</span>
                      </div>
                      <div className="grid grid-cols-3 px-3.5 py-2.5">
                        <span>02 Preview</span>
                        <span className="text-red-400">FAIL</span>
                        <span className="text-red-300">minAmountOut omitted</span>
                      </div>
                      <div className="grid grid-cols-3 px-3.5 py-2.5 bg-red-500/[0.06]">
                        <span>03 Mutate</span>
                        <span className="text-red-400">BLIND_SPOT</span>
                        <span className="text-red-300">0.62 → 0.31 invisible</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </section>

        {/* FINAL CTA */}
        <section className="max-w-4xl mx-auto px-4 sm:px-6 pb-20 sm:pb-28 text-center">
          <Reveal>
            <div className="liquid-glass rounded-[34px] p-8 sm:p-14 space-y-5">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full liquid-glass-pill font-mono text-[10px] uppercase tracking-[0.14em] text-emerald-300">
                <Layers className="w-3.5 h-3.5" />
                READY IN BROWSER · ZERO WALLET CONNECTION REQUIRED
              </div>
              <h2 className="font-display font-bold text-3xl sm:text-5xl tracking-[-0.03em] text-liquid-chrome">
                Verify Every Byte Before Your Users Sign.
              </h2>
              <p className="text-sm sm:text-base text-[#94A3B8] max-w-xl mx-auto leading-relaxed">
                Open IntentDiff Studio to inspect all 5 live presets, trigger real blind-spot
                mutations, or audit live Solana Devnet transactions in one click.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3.5 pt-3">
                <Link
                  href="/studio"
                  className="liquid-btn-primary rounded-full px-8 py-3.5 font-sans font-semibold text-sm inline-flex items-center gap-2"
                >
                  Launch App
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/studio?tab=lab"
                  className="liquid-btn-secondary rounded-full px-6 py-3.5 font-sans font-medium text-sm inline-flex items-center gap-2"
                >
                  <FlaskConical className="w-4 h-4 text-sky-400" />
                  Try Mutation Lab
                </Link>
              </div>
            </div>
          </Reveal>
        </section>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/10 bg-black/45 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 font-mono text-[11px] text-[#64748B]">
          <div className="flex items-center gap-2 text-[#94A3B8]">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span>IntentDiff Studio · Solana Clear Signing Conformance</span>
          </div>
          <div className="flex items-center gap-4">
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
