'use client';

import React, { useState } from 'react';
import Link from 'next/link';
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
    <div className="min-h-screen bg-liquid-canvas relative overflow-hidden flex flex-col">
      {/* Ambient Liquid Caustic Orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-0"
      >
        <div className="animate-orb-slow absolute -top-28 -left-24 w-[460px] h-[460px] rounded-full bg-emerald-500/12 blur-[120px]" />
        <div className="animate-orb-reverse absolute top-24 -right-24 w-[440px] h-[440px] rounded-full bg-sky-400/12 blur-[120px]" />
        <div className="animate-orb-slow absolute bottom-0 left-1/3 w-[380px] h-[380px] rounded-full bg-teal-400/8 blur-[130px]" />
      </div>

      {/* Floating Apple Liquid Glass Capsule Navbar */}
      <header className="sticky top-4 z-50 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto liquid-glass-nav rounded-full px-3 sm:px-5 h-14 flex items-center justify-between gap-3">
          {/* Brand */}
          <Link href="/" className="flex items-center gap-2.5 min-w-0 group">
            <div className="w-8 h-8 rounded-full liquid-glass-pill flex items-center justify-center shrink-0 relative">
              <div className="w-2.5 h-2.5 rounded-full bg-[#22C55E] shadow-[0_0_12px_rgba(34,197,94,0.8)]" />
            </div>
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-display font-extrabold tracking-tight text-sm sm:text-base text-[#F5F7FA]">
                INTENTDIFF
              </span>
              <span className="hidden sm:inline font-mono text-[10px] uppercase tracking-[0.14em] px-2 py-0.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 text-emerald-300">
                sRFC 39 · 41
              </span>
            </div>
          </Link>

          {/* Center Nav */}
          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-1 font-sans text-xs text-[#A3B0C2]"
          >
            <a
              href="#capabilities"
              className="px-3 py-1.5 rounded-full hover:text-white hover:bg-white/[0.06] transition-colors"
            >
              Capabilities
            </a>
            <a
              href="#live-proof"
              className="px-3 py-1.5 rounded-full hover:text-white hover:bg-white/[0.06] transition-colors"
            >
              On-Chain Proof
            </a>
            <a
              href="#ci-gate"
              className="px-3 py-1.5 rounded-full hover:text-white hover:bg-white/[0.06] transition-colors"
            >
              CI Gate
            </a>
            <Link
              href="/studio?tab=live"
              className="px-3 py-1.5 rounded-full hover:text-white hover:bg-white/[0.06] transition-colors inline-flex items-center gap-1.5"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Live Chain
            </Link>
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2 shrink-0">
            {devnet?.explorerUrl && (
              <a
                href={devnet.explorerUrl}
                target="_blank"
                rel="noreferrer"
                className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full liquid-glass-pill font-mono text-[11px] text-[#CBD5E1] hover:text-emerald-300 transition-colors"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span>Devnet {truncateAddress(devnet.programId, 4, 4)}</span>
                <ArrowUpRight className="w-3 h-3 opacity-70" />
              </a>
            )}
            <Link
              href="/studio"
              className="liquid-btn-primary rounded-full px-4 py-2 font-sans font-semibold text-xs inline-flex items-center gap-1.5"
            >
              Launch App
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1">
        {/* HERO SECTION */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 sm:pt-16 pb-16 sm:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-6 space-y-6 animate-reveal">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full liquid-glass-pill font-mono text-[11px] text-emerald-300">
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                <span>SOLANA CLEAR SIGNING CI · LIVE ON DEVNET</span>
              </div>

              <h1 className="font-display font-extrabold text-4xl sm:text-5xl lg:text-[56px] leading-[1.04] tracking-tight">
                <span className="text-liquid-chrome block">See What Users</span>
                <span className="text-liquid-emerald block mt-1">Actually Sign.</span>
              </h1>

              <p className="text-sm sm:text-base text-[#A3B0C2] leading-relaxed max-w-xl">
                Solana dApps already test that transactions execute.{' '}
                <strong className="text-[#F5F7FA] font-medium">IntentDiff</strong> tests that a
                pull request never hides slippage, drifts token decimals, or diverges from user
                intent on the Clear Signing screen.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/studio"
                  className="liquid-btn-primary rounded-full px-6 py-3 font-sans font-semibold text-sm inline-flex items-center gap-2"
                >
                  Launch Studio
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/studio?tab=live"
                  className="liquid-btn-secondary rounded-full px-5 py-3 font-sans font-medium text-sm inline-flex items-center gap-2"
                >
                  <Radio className="w-4 h-4 text-emerald-400" />
                  Inspect Live Devnet Tx
                </Link>
              </div>

              {/* Trust / Proof Mini Strip */}
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 font-mono text-[11px] text-[#8B98AB]">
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
            </div>

            {/* Right Interactive Liquid Glass Hero Preview */}
            <div className="lg:col-span-6 animate-reveal stagger-2">
              <div
                className={`liquid-glass rounded-[28px] p-4 sm:p-5 space-y-4 transition-all duration-300 ${
                  heroMode === 'blindspot' ? 'border-red-400/50' : ''
                }`}
              >
                {/* Interactive Mode Switcher Pill */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#9BA6B8]">
                    <Cpu className="w-3.5 h-3.5 text-sky-400" />
                    LIVE ENGINE PREVIEW
                  </div>
                  <div className="inline-flex p-1 rounded-full bg-black/45 border border-white/10">
                    <button
                      type="button"
                      onClick={() => setHeroMode('healthy')}
                      className={`px-3 py-1 rounded-full font-mono text-[11px] transition-all cursor-pointer ${
                        heroMode === 'healthy'
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
                          : 'text-[#8B98AB] hover:text-white border border-transparent'
                      }`}
                    >
                      Healthy PR
                    </button>
                    <button
                      type="button"
                      onClick={() => setHeroMode('blindspot')}
                      className={`px-3 py-1 rounded-full font-mono text-[11px] transition-all cursor-pointer ${
                        heroMode === 'blindspot'
                          ? 'bg-red-500/20 text-red-300 border border-red-400/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
                          : 'text-[#8B98AB] hover:text-white border border-transparent'
                      }`}
                    >
                      Blind Spot PR
                    </button>
                  </div>
                </div>

                {/* Layer 1 + Layer 2 Compact Pills */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="rounded-2xl bg-black/35 border border-white/10 p-3.5">
                    <div className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#7F8CA0] mb-1">
                      01 · USER INTENT
                    </div>
                    <div className="font-mono text-xs text-white font-semibold">
                      100 USDC → min 0.62 SOL
                    </div>
                    <div className="font-mono text-[10px] text-[#8B98AB] mt-1">
                      Expected: 620,000,000 lamports
                    </div>
                  </div>

                  <div className="rounded-2xl bg-black/35 border border-white/10 p-3.5">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#7F8CA0]">
                        02 · MUTATED TX BYTES
                      </span>
                      <span className="font-mono text-[9px] px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
                        DECODED
                      </span>
                    </div>
                    <div className="font-mono text-xs text-white font-semibold">
                      {heroMode === 'healthy'
                        ? '0.62 SOL → 0.31 SOL (visible)'
                        : '0.62 SOL → 0.31 SOL (-50%)'}
                    </div>
                    <div className="font-mono text-[10px] text-[#8B98AB] mt-1">
                      Anchor swapExactIn · 24 bytes
                    </div>
                  </div>
                </div>

                {/* Layer 3 — iPhone Liquid Glass Signing Card */}
                <div
                  className={`rounded-[22px] p-4 border relative overflow-hidden transition-all duration-300 ${
                    heroMode === 'blindspot'
                      ? 'bg-gradient-to-br from-red-950/45 via-[#0A0E17]/90 to-[#070A10]/95 border-red-400/55 animate-blindspot'
                      : 'bg-gradient-to-br from-emerald-950/35 via-[#0A0F19]/90 to-[#070A10]/95 border-white/16'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 pb-2.5 mb-3 border-b border-white/10">
                    <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#A3B0C2]">
                      <Lock className="w-3 h-3 text-emerald-400" />
                      03 · CODAMA CLEAR SIGNING SCREEN
                    </div>
                    <span
                      className={`font-mono text-[10px] uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
                        heroMode === 'healthy'
                          ? 'border-emerald-400/40 bg-emerald-400/15 text-emerald-300'
                          : 'border-red-400/50 bg-red-500/20 text-red-300'
                      }`}
                    >
                      {heroMode === 'healthy' ? 'PASS · EXIT 0' : 'BLIND SPOT · EXIT 1'}
                    </span>
                  </div>

                  <p className="font-display font-bold text-base sm:text-lg text-white leading-snug [overflow-wrap:anywhere]">
                    {previewText}
                  </p>

                  <div className="mt-3 rounded-xl bg-black/40 border border-white/10 divide-y divide-white/[0.06] font-mono text-xs">
                    <div className="px-3 py-2 flex items-center justify-between">
                      <span className="text-[#7F8CA0] text-[10px] uppercase">Amount In</span>
                      <span className="text-white font-medium">100 USDC</span>
                    </div>
                    <div className="px-3 py-2 flex items-center justify-between">
                      <span className="text-[#7F8CA0] text-[10px] uppercase">Minimum Output</span>
                      {heroMode === 'healthy' ? (
                        <span className="text-emerald-300 font-semibold">0.62 SOL</span>
                      ) : (
                        <span className="text-red-400 font-semibold">OMITTED (skip:&quot;always&quot;)</span>
                      )}
                    </div>
                    <div className="px-3 py-2 flex items-center justify-between">
                      <span className="text-[#7F8CA0] text-[10px] uppercase">Recipient</span>
                      <span className="text-[#CBD5E1]">DbTxNudx…azoJYf</span>
                    </div>
                  </div>

                  {heroMode === 'blindspot' && (
                    <div className="mt-3 rounded-xl px-3 py-2.5 bg-red-500/15 border border-red-400/45 flex items-start gap-2 font-mono text-[11px] text-red-200">
                      <AlertOctagon className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                      <span>
                        {blindSpotFinding?.explanation ??
                          'minAmountOut changed in signed bytes (0.62 → 0.31 SOL) while the user preview stayed identical. PR blocked automatically.'}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="font-mono text-[10px] text-[#7F8CA0]">
                    Engine: @codama/dynamic-instructions@1.0.0
                  </span>
                  <Link
                    href={heroMode === 'blindspot' ? '/studio?tab=lab' : '/studio'}
                    className="font-mono text-[11px] text-emerald-300 hover:text-emerald-200 inline-flex items-center gap-1"
                  >
                    Open full oscilloscope
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* VERIFIED ON-CHAIN PROOF STRIP */}
        <section id="live-proof" className="max-w-6xl mx-auto px-4 sm:px-6 pb-16 sm:pb-20">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <a
              href={
                devnet?.explorerUrl ??
                'https://explorer.solana.com/address/A1s6upNL9nMgTxYTUhUzJWvXQ3dvybDBqG4xEisTxsP7?cluster=devnet'
              }
              target="_blank"
              rel="noreferrer"
              className="liquid-glass rounded-2xl p-4 hover:border-emerald-400/45 transition-all group"
            >
              <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-emerald-300 mb-1.5">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  DEVNET PROGRAM
                </span>
                <ArrowUpRight className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100" />
              </div>
              <div className="font-mono font-semibold text-sm text-white">
                {truncateAddress(
                  devnet?.programId ?? 'A1s6upNL9nMgTxYTUhUzJWvXQ3dvybDBqG4xEisTxsP7',
                  8,
                  6,
                )}
              </div>
              <p className="text-xs text-[#8B98AB] mt-1">
                Verified Anchor quote &amp; slippage contract on Solana Devnet
              </p>
            </a>

            <Link
              href="/studio?tab=live"
              className="liquid-glass rounded-2xl p-4 hover:border-sky-400/45 transition-all group"
            >
              <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-sky-300 mb-1.5">
                <span>LIVE SWAP PROOF</span>
                <ArrowRight className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100" />
              </div>
              <div className="font-mono font-semibold text-sm text-white">
                4tiJr5Fn…puT6
              </div>
              <p className="text-xs text-[#8B98AB] mt-1">
                Real Devnet tx verified <span className="text-emerald-300">CLEAR_SIGNED</span> via RPC
              </p>
            </Link>

            <Link
              href="/studio?tab=live"
              className="liquid-glass rounded-2xl p-4 hover:border-amber-400/45 transition-all group"
            >
              <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-amber-300 mb-1.5">
                <span>REAL-WORLD BUG CAUGHT</span>
                <ArrowRight className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100" />
              </div>
              <div className="font-mono font-semibold text-sm text-white">
                3gKCgRVB…KQGPW
              </div>
              <p className="text-xs text-[#8B98AB] mt-1">
                Live Devnet Stake tx guarded for legacy Clock sysvar shift
              </p>
            </Link>

            <div className="liquid-glass rounded-2xl p-4">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#9BA6B8] mb-1.5">
                DETERMINISTIC SUITE
              </div>
              <div className="font-display font-extrabold text-2xl text-white">
                24 / 24 <span className="font-mono text-xs font-normal text-emerald-300">PASS</span>
              </div>
              <p className="text-xs text-[#8B98AB] mt-1">
                Core TS + Rust Anchor tests with zero mocked previews
              </p>
            </div>
          </div>
        </section>

        {/* BENTO CAPABILITIES GRID */}
        <section id="capabilities" className="max-w-6xl mx-auto px-4 sm:px-6 pb-20">
          <div className="max-w-2xl mb-8 space-y-2">
            <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-emerald-300">
              BUILT FOR SOLANA 1.0 &amp; BREAKPOINT 2026
            </div>
            <h2 className="font-display font-extrabold text-2xl sm:text-4xl text-liquid-chrome tracking-tight">
              Four verification instruments in one Liquid Glass studio.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            {/* Bento 1 */}
            <Link
              href="/studio?tab=inspector"
              className="md:col-span-7 liquid-glass rounded-[24px] p-6 hover:border-white/28 transition-all group flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-2xl liquid-glass-pill flex items-center justify-center text-emerald-300">
                  <ScanLine className="w-5 h-5" />
                </div>
                <h3 className="font-display font-bold text-xl text-white">
                  3-Layer Signing Diff Inspector
                </h3>
                <p className="text-sm text-[#9BA6B8] leading-relaxed">
                  Runs your candidate PR transaction builder, decodes raw Solana message bytes, and
                  independently validates Codama sRFC 39 output. Distinguishes{' '}
                  <span className="text-white">builder bugs</span> from{' '}
                  <span className="text-white">display decimal drifts</span>.
                </p>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-white/10 font-mono text-xs text-emerald-300">
                <span>5 live presets · Swap + Stake</span>
                <span className="inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                  Open Inspector <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>

            {/* Bento 2 */}
            <Link
              href="/studio?tab=lab"
              className="md:col-span-5 liquid-glass rounded-[24px] p-6 hover:border-red-400/40 transition-all group flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-2xl liquid-glass-pill flex items-center justify-center text-red-300">
                  <FlaskConical className="w-5 h-5" />
                </div>
                <h3 className="font-display font-bold text-xl text-white">
                  Blind-Spot Mutation Lab
                </h3>
                <p className="text-sm text-[#9BA6B8] leading-relaxed">
                  Automatically mutates <code className="font-mono text-white">minAmountOut</code>,{' '}
                  <code className="font-mono text-white">recipient</code>, and extra signers. If
                  signed bytes change while the preview stays frozen, PR fails with{' '}
                  <span className="text-red-300">BLIND_SPOT</span>.
                </p>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-white/10 font-mono text-xs text-red-300">
                <span>--mutate oscilloscope</span>
                <span className="inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                  Test Mutations <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>

            {/* Bento 3 */}
            <Link
              href="/studio?tab=srfc41"
              className="md:col-span-5 liquid-glass rounded-[24px] p-6 hover:border-sky-400/40 transition-all group flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-2xl liquid-glass-pill flex items-center justify-center text-sky-300">
                  <GitMerge className="w-5 h-5" />
                </div>
                <h3 className="font-display font-bold text-xl text-white">
                  sRFC 41 Multi-Ix Collapse
                </h3>
                <p className="text-sm text-[#9BA6B8] leading-relaxed">
                  Strips ComputeBudget &amp; ATA scaffolding to reduce 5 raw instructions into 1
                  human-readable net intent — while immediately flagging hidden{' '}
                  <span className="text-red-300">Approve</span> or{' '}
                  <span className="text-red-300">Transfer</span> leakage.
                </p>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-white/10 font-mono text-xs text-sky-300">
                <span>5 → 1 value-flow reducer</span>
                <span className="inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                  Inspect Flow <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>

            {/* Bento 4 */}
            <Link
              href="/studio?tab=live"
              className="md:col-span-7 liquid-glass rounded-[24px] p-6 hover:border-emerald-400/40 transition-all group flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-2xl liquid-glass-pill flex items-center justify-center text-emerald-300">
                  <Radio className="w-5 h-5" />
                </div>
                <h3 className="font-display font-bold text-xl text-white">
                  Live Solana RPC Wire Auditor + Custom IDL Studio
                </h3>
                <p className="text-sm text-[#9BA6B8] leading-relaxed">
                  Paste any real Solana Devnet or Mainnet transaction signature — or paste your own
                  Codama IDL JSON — to audit legacy/v0 wire bytes, Address Lookup Tables, and real
                  Clear Signing coverage in seconds.
                </p>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-white/10 font-mono text-xs text-emerald-300">
                <span>Devnet &amp; Mainnet JSON-RPC</span>
                <span className="inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                  Inspect Live Chain <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          </div>
        </section>

        {/* GITHUB CI GATE SECTION */}
        <section id="ci-gate" className="max-w-6xl mx-auto px-4 sm:px-6 pb-20">
          <div className="liquid-glass rounded-[28px] p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-4">
              <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-sky-300">
                <GitPullRequest className="w-4 h-4" />
                DROP-IN GITHUB ACTION
              </div>
              <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-white tracking-tight">
                Fail the PR before users sign blindly.
              </h2>
              <p className="text-sm text-[#9BA6B8] leading-relaxed">
                Ledger tests historical transactions on-device. IntentDiff shifts Clear Signing
                verification left into every dApp pull request — posting an exact expected vs.
                rendered Markdown diff table with zero wallet keys required.
              </p>
              <div className="flex flex-wrap gap-2.5 pt-1">
                <Link
                  href="/studio?tab=custom"
                  className="liquid-btn-secondary rounded-full px-4 py-2.5 font-mono text-xs inline-flex items-center gap-1.5"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-emerald-300" />
                  Try Custom IDL &amp; PR Report
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-2xl bg-[#05080F]/90 border border-white/12 p-4 sm:p-5 font-mono text-xs space-y-3 overflow-x-auto">
              <div className="flex items-center justify-between border-b border-white/10 pb-2.5 text-[11px] text-[#8B98AB]">
                <span className="inline-flex items-center gap-2">
                  <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                  .github/workflows/clear-signing.yml
                </span>
                <span className="text-red-300">PR #42 · CHECK FAILED (EXIT 1)</span>
              </div>
              <pre className="text-[11px] leading-relaxed text-[#CBD5E1]">
{`$ npx tsx packages/core/src/cli.ts --all --check --mutate

[FAIL] Swap 100 USDC -> min 0.62 SOL
  Message Layer: PASS   (0.62 SOL · 620000000 lamports)
  Preview Layer: FAIL   (Minimum Output omitted by skip:"always")
  --mutate:      🚨 BLIND_SPOT
    minAmountOut: 0.62 SOL -> 0.31 SOL (tx bytes changed)
    Preview:      IDENTICAL ("Swap 100 USDC to DbTxN…azoJYf")`}
              </pre>
            </div>
          </div>
        </section>

        {/* FINAL LAUNCH CTA CAPSULE */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-20">
          <div className="liquid-glass rounded-[32px] p-8 sm:p-12 text-center space-y-5 relative overflow-hidden">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full liquid-glass-pill font-mono text-[10px] uppercase tracking-[0.16em] text-emerald-300">
              <Layers className="w-3.5 h-3.5" />
              ZERO WALLET REQUIRED · LIVE IN BROWSER
            </div>
            <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-liquid-chrome tracking-tight">
              Ready to audit your Solana signing flows?
            </h2>
            <p className="text-sm sm:text-base text-[#9BA6B8] max-w-xl mx-auto">
              Launch the interactive IntentDiff Studio to inspect all 5 live presets, trigger real
              blind-spot mutations, or paste any live Devnet/Mainnet transaction signature.
            </p>
            <div className="pt-2 flex flex-wrap justify-center gap-3">
              <Link
                href="/studio"
                className="liquid-btn-primary rounded-full px-7 py-3.5 font-sans font-semibold text-sm inline-flex items-center gap-2"
              >
                Launch IntentDiff Studio
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/studio?tab=lab"
                className="liquid-btn-secondary rounded-full px-6 py-3.5 font-sans font-medium text-sm inline-flex items-center gap-2"
              >
                <ShieldAlert className="w-4 h-4 text-red-400" />
                Open Blind-Spot Lab
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Honest Scope Footer */}
      <footer className="relative z-10 border-t border-white/10 bg-[#04060A]/80 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 font-mono text-[11px] text-[#7F8CA0]">
          <div className="flex items-start gap-2 max-w-2xl">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              IntentDiff verifies unsigned Solana messages and Codama sRFC 39/41 previews at PR
              time. Hardware screens shown in Studio are interactive simulations driven by live
              Codama output.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <Link href="/studio" className="text-emerald-300 hover:text-emerald-200">
              Launch Studio
            </Link>
            <span>·</span>
            <span>MIT License</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
