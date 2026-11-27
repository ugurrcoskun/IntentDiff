'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  AlertOctagon,
  ArrowLeftRight,
  CheckCircle2,
  FlaskConical,
  Loader2,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  Zap,
} from 'lucide-react';
import type {
  AnalyzeApiResponse,
  FaultInjection,
  FlowKind,
  IntentDiffReport,
} from '@/lib/types';
import { base64ToHex, diffHexBytes, getStatusPalette } from '@/lib/format';
import { WalletMockCard } from './WalletMockCard';

interface BlindSpotLabProps {
  initialFlow?: FlowKind;
  initialFaults?: FaultInjection;
}

const ALT_RECIPIENT = 'HWNak36NDrCwmJWm3zaDPsyHk4hyc5SXrw43Ekc3s2Ev';
const EXTRA_SIGNER = 'BvLrDFbnJBU1NB14Bp7XSKzDGGL3X2nSRemy2n39bqmi';

interface ToggleCardProps {
  active: boolean;
  onToggle: () => void;
  category: 'MESSAGE' | 'IDL' | 'SIGNER';
  title: string;
  subtitle: string;
  dangerTone?: 'red' | 'amber';
}

function ToggleSwitchCard({
  active,
  onToggle,
  category,
  title,
  subtitle,
  dangerTone = 'red',
}: ToggleCardProps) {
  const activeBorder =
    dangerTone === 'amber'
      ? 'border-amber-400/55 bg-amber-500/[0.11]'
      : 'border-red-400/55 bg-red-500/[0.11]';
  const activeBadge =
    dangerTone === 'amber'
      ? 'text-amber-200 border-amber-400/45 bg-amber-500/18'
      : 'text-red-200 border-red-400/45 bg-red-500/18';

  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.985 }}
      onClick={onToggle}
      aria-pressed={active}
      className={`text-left w-full p-4 rounded-2xl border transition-all cursor-pointer flex items-start justify-between gap-3 ${
        active
          ? activeBorder
          : 'border-white/[0.09] bg-black/35 hover:border-white/22 hover:bg-white/[0.04]'
      }`}
    >
      <div className="min-w-0">
        <div className="flex items-center gap-2 mb-1.5">
          <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#94A3B8]">
            {category}
          </span>
          {active && (
            <span
              className={`font-mono text-[10px] uppercase px-2 py-0.5 rounded-full border ${activeBadge}`}
            >
              ARMED
            </span>
          )}
        </div>
        <div className="font-display text-[15px] font-semibold text-white leading-snug">
          {title}
        </div>
        <div className="font-sans text-xs text-[#CBD5E1] mt-1 leading-snug">
          {subtitle}
        </div>
      </div>

      {/* Apple iOS Liquid Glass Spring Toggle */}
      <div
        className={`w-11 h-6 rounded-full shrink-0 border flex items-center p-0.5 transition-colors mt-0.5 ${
          active
            ? dangerTone === 'amber'
              ? 'border-amber-400/70 bg-amber-500/35 justify-end'
              : 'border-red-400/70 bg-red-500/35 justify-end'
            : 'border-white/15 bg-black/50 justify-start'
        }`}
      >
        <motion.div
          layout
          transition={{ type: 'spring', stiffness: 500, damping: 32 }}
          className={`w-4.5 h-4.5 rounded-full shadow-sm ${
            active
              ? dangerTone === 'amber'
                ? 'bg-amber-300'
                : 'bg-red-300'
              : 'bg-[#94A3B8]'
          }`}
        />
      </div>
    </motion.button>
  );
}

export function BlindSpotLab({
  initialFlow = 'swap.exactIn',
  initialFaults,
}: BlindSpotLabProps) {
  const hasPresetFaults = Boolean(initialFaults && Object.keys(initialFaults).length > 0);
  const [flow, setFlow] = useState<FlowKind>(initialFlow);
  const [mutateMinOut, setMutateMinOut] = useState(
    hasPresetFaults ? Boolean(initialFaults?.idlHideField) : true,
  );
  const [mutateRecipient, setMutateRecipient] = useState(
    initialFaults?.idlHideField === 'recipient',
  );
  const [corruptDecimals, setCorruptDecimals] = useState(
    initialFaults?.idlWrongDecimals !== undefined,
  );
  const [hideWithSkipAlways, setHideWithSkipAlways] = useState(
    hasPresetFaults ? Boolean(initialFaults?.idlHideField) : true,
  );
  const [injectExtraSigner, setInjectExtraSigner] = useState(
    Boolean(initialFaults?.injectExtraSigner),
  );
  const [runFullMutationSweep, setRunFullMutationSweep] = useState(true);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<AnalyzeApiResponse | null>(null);
  const [pulseKey, setPulseKey] = useState(0);
  const abortRef = useRef<AbortController | null>(null);

  const runLiveLab = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);

    const inputOverrides: Record<string, string> = {};
    if (flow === 'swap.exactIn' && mutateMinOut) {
      inputOverrides.minAmountOutSol = '0.31';
    }
    if (flow === 'stake.withdraw' && mutateMinOut) {
      inputOverrides.amountSol = '15';
    }
    if (mutateRecipient) {
      inputOverrides.recipient = ALT_RECIPIENT;
    }

    const faults: FaultInjection = {};
    if (corruptDecimals) {
      faults.idlWrongDecimals = 8;
    }
    if (hideWithSkipAlways) {
      faults.idlHideField =
        mutateRecipient && !mutateMinOut
          ? 'recipient'
          : flow === 'swap.exactIn'
            ? 'minAmountOut'
            : 'amount';
    }
    if (injectExtraSigner) {
      faults.injectExtraSigner = EXTRA_SIGNER;
    }

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          flow,
          inputOverrides:
            Object.keys(inputOverrides).length > 0 ? inputOverrides : undefined,
          faults: Object.keys(faults).length > 0 ? faults : undefined,
          runMutations: runFullMutationSweep,
          compareBaseline: true,
        }),
      });

      const json = (await res.json()) as AnalyzeApiResponse & { error?: string };
      if (!res.ok) {
        throw new Error(json.error ?? `Analyze API returned HTTP ${res.status}`);
      }
      setData(json);
      setPulseKey((k) => k + 1);
    } catch (err) {
      if ((err as Error).name === 'AbortError') return;
      setError((err as Error).message || 'Failed to run live mutation analysis.');
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, [
    flow,
    mutateMinOut,
    mutateRecipient,
    corruptDecimals,
    hideWithSkipAlways,
    injectExtraSigner,
    runFullMutationSweep,
  ]);

  useEffect(() => {
    void runLiveLab();
    return () => abortRef.current?.abort();
  }, [runLiveLab]);

  const handleReset = () => {
    setMutateMinOut(false);
    setMutateRecipient(false);
    setCorruptDecimals(false);
    setHideWithSkipAlways(false);
    setInjectExtraSigner(false);
  };

  const baseline: IntentDiffReport | undefined = data?.baselineReport;
  const mutated: IntentDiffReport | undefined = data?.report;

  const baseB64 = baseline?.messageLayer.decoded?.rawMessageBase64 ?? '';
  const mutB64 = mutated?.messageLayer.decoded?.rawMessageBase64 ?? '';
  const baseHex =
    (baseB64 ? base64ToHex(baseB64) : '') ||
    baseline?.messageLayer.decoded?.rawMessageHexPreview ||
    '';
  const mutHex =
    (mutB64 ? base64ToHex(mutB64) : '') ||
    mutated?.messageLayer.decoded?.rawMessageHexPreview ||
    '';
  const basePreviewText = baseline?.previewLayer.preview?.renderedText ?? '';
  const mutPreviewText = mutated?.previewLayer.preview?.renderedText ?? '';

  const messageBytesChanged = Boolean(baseHex && mutHex && baseHex !== mutHex);
  const previewTextIdentical = Boolean(
    basePreviewText && mutPreviewText && basePreviewText === mutPreviewText,
  );
  const liveBlindSpotTriggered = messageBytesChanged && previewTextIdentical;
  const baselineValues = new Map(
    baseline?.messageLayer.comparisons.map(({ field, actual }) => [field, actual]),
  );
  const messageChanges =
    mutated?.messageLayer.comparisons.flatMap(({ field, label, actual }) => {
      const before = baselineValues.get(field);
      return before && actual && before !== actual ? [`${label} ${before} → ${actual}`] : [];
    }) ?? [];
  const comparisonDetail = loading
    ? 'Comparing the selected messages and previews…'
    : liveBlindSpotTriggered
      ? messageChanges.join(' · ') ||
        'The compiled bytes changed while the Codama hardware preview stayed identical.'
      : messageBytesChanged
        ? 'The unsigned message and its Clear Signing preview both updated visibly.'
        : mutated && !previewTextIdentical
          ? 'The same message produced a drifted Clear Signing display.'
          : 'Toggle any mutator below to test live Clear Signing resilience.';

  const hexTokens = diffHexBytes(mutHex, baseHex);
  const changedByteCount = hexTokens.filter((t) => t.changed).length;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Lab Header & Flow Selector */}
      <section className="liquid-glass rounded-[28px] p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-white/[0.08]">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.12em] text-emerald-400">
              <FlaskConical className="w-4 h-4" />
              Live Blind-Spot Mutation Lab
            </div>
            <h1 className="font-display font-bold text-2xl sm:text-3xl text-white tracking-[-0.025em]">
              Mutate Transaction Bytes &amp; Inject IDL Faults
            </h1>
            <p className="text-sm text-[#CBD5E1] max-w-2xl">
              Toggle any fault below to recompile with{' '}
              <code className="font-mono text-white">@solana/kit</code> and compare the live
              hardware screens side-by-side.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="inline-flex p-1 rounded-full bg-black/45 border border-white/10">
              {(['swap.exactIn', 'stake.withdraw'] as FlowKind[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFlow(f)}
                  className={`px-4 py-1.5 rounded-full font-mono text-xs cursor-pointer transition-colors ${
                    flow === f
                      ? 'bg-white/15 text-white border border-white/15'
                      : 'text-[#94A3B8] hover:text-white border border-transparent'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="liquid-btn-secondary inline-flex items-center gap-1.5 px-4 py-2 rounded-full font-sans text-xs font-medium cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Clean
            </button>
          </div>
        </div>

        {/* Interactive Mutation & Fault Control Deck */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
            <span className="font-mono text-xs uppercase tracking-[0.12em] text-[#94A3B8] flex items-center gap-2">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Control Deck · 5 Live Mutators
            </span>
            <label className="inline-flex items-center gap-2 font-sans text-xs text-[#CBD5E1] cursor-pointer">
              <input
                type="checkbox"
                checked={runFullMutationSweep}
                onChange={(e) => setRunFullMutationSweep(e.target.checked)}
                className="accent-emerald-400 rounded"
              />
              Run full --mutate sweep
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <ToggleSwitchCard
              active={mutateMinOut}
              onToggle={() => setMutateMinOut((v) => !v)}
              category="MESSAGE"
              title={
                flow === 'swap.exactIn'
                  ? 'minAmountOut -50%'
                  : 'Withdraw Amount 10x'
              }
              subtitle={
                flow === 'swap.exactIn'
                  ? 'Drop min output from 0.62 SOL → 0.31 SOL'
                  : 'Increase withdraw from 1.5 SOL → 15 SOL'
              }
            />
            <ToggleSwitchCard
              active={hideWithSkipAlways}
              onToggle={() => setHideWithSkipAlways((v) => !v)}
              category="IDL"
              title='IDL skip: "always"'
              subtitle={`Hide ${
                mutateRecipient && !mutateMinOut
                  ? 'recipient'
                  : flow === 'swap.exactIn'
                    ? 'minAmountOut'
                    : 'amount'
              } from the hardware screen`}
            />
            <ToggleSwitchCard
              active={mutateRecipient}
              onToggle={() => setMutateRecipient((v) => !v)}
              category="MESSAGE"
              title="Swap Recipient A → B"
              subtitle="Redirect output to HWNak3…s2Ev"
            />
            <ToggleSwitchCard
              active={corruptDecimals}
              onToggle={() => setCorruptDecimals((v) => !v)}
              category="IDL"
              title="Decimals Drift 9 → 8"
              subtitle="10x display scale error (6.2 SOL instead of 0.62)"
              dangerTone="amber"
            />
            <ToggleSwitchCard
              active={injectExtraSigner}
              onToggle={() => setInjectExtraSigner((v) => !v)}
              category="SIGNER"
              title="Extra Hidden Signer"
              subtitle="Append unauthorized signer BvLr…bqmi"
              dangerTone="amber"
            />
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-2xl border border-red-400/50 bg-red-500/10 p-4 font-sans text-sm text-red-200">
          {error}
        </div>
      )}

      {/* Signal Comparator Banner */}
      <section
        key={pulseKey}
        aria-live="polite"
        className={`rounded-[26px] p-5 sm:p-6 border transition-all ${
          liveBlindSpotTriggered
            ? 'border-red-400/70 bg-red-500/[0.11] animate-blindspot'
            : messageBytesChanged && !previewTextIdentical
              ? 'border-emerald-400/45 bg-emerald-500/[0.08]'
              : 'liquid-glass-studio'
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            {loading ? (
              <Loader2 className="w-5 h-5 text-[#94A3B8] animate-spin shrink-0 mt-0.5" />
            ) : liveBlindSpotTriggered ? (
              <AlertOctagon className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            ) : messageBytesChanged ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <Activity className="w-5 h-5 text-[#94A3B8] shrink-0 mt-0.5" />
            )}

            <div>
              <span
                className={`font-display font-bold text-lg sm:text-xl tracking-[-0.015em] ${
                  liveBlindSpotTriggered
                    ? 'text-red-300'
                    : messageBytesChanged
                      ? 'text-emerald-300'
                      : 'text-white'
                }`}
              >
                {liveBlindSpotTriggered
                  ? 'Blind Spot Detected · Bytes Changed While Screen Stayed Frozen'
                  : messageBytesChanged && !previewTextIdentical
                    ? 'Safe · Message and Hardware Preview Both Updated'
                    : !messageBytesChanged && !previewTextIdentical && mutated
                      ? 'Display Drift Detected · Message Identical, Screen Altered'
                      : 'Clean Baseline · Toggle Any Mutator Above'}
              </span>
              <p className="font-sans text-sm text-[#CBD5E1] mt-1">{comparisonDetail}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 font-mono text-xs">
            <span
              className={`px-3 py-1 rounded-full border ${
                messageBytesChanged
                  ? 'border-emerald-400/40 bg-emerald-500/12 text-emerald-300'
                  : 'border-white/12 bg-black/40 text-[#94A3B8]'
              }`}
            >
              BYTES: {messageBytesChanged ? `${changedByteCount} CHANGED` : 'IDENTICAL'}
            </span>
            <span
              className={`px-3 py-1 rounded-full border ${
                previewTextIdentical && messageBytesChanged
                  ? 'border-red-400/55 bg-red-500/15 text-red-300'
                  : !previewTextIdentical
                    ? 'border-emerald-400/40 bg-emerald-500/12 text-emerald-300'
                    : 'border-white/12 bg-black/40 text-[#94A3B8]'
              }`}
            >
              SCREEN: {previewTextIdentical ? 'IDENTICAL' : 'CHANGED'}
            </span>
          </div>
        </div>
      </section>

      {/* Side-by-Side Hardware Screens: BASELINE vs MUTATED */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
              <span className="font-display font-semibold text-base text-white">
                Baseline (Control)
              </span>
            </div>
            <span className="font-mono text-xs px-3 py-0.5 rounded-full liquid-glass-pill text-[#CBD5E1]">
              {baseline?.overallStatus ?? '—'}
            </span>
          </div>

          <WalletMockCard
            preview={baseline?.previewLayer.preview ?? null}
            status={baseline?.previewLayer.status ?? 'UNVERIFIABLE'}
            errorMessage={baseline?.previewLayer.errorMessage}
            deviceLabel="BASELINE · HARDWARE SCREEN"
            variant="baseline"
          />
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <Zap
                className={`w-4 h-4 ${
                  liveBlindSpotTriggered ? 'text-red-400' : 'text-amber-400'
                }`}
              />
              <span className="font-display font-semibold text-base text-white">
                Mutated / Fault-Injected
              </span>
            </div>
            <span
              className={`font-mono text-xs uppercase px-3 py-0.5 rounded-full liquid-glass-pill ${
                mutated ? getStatusPalette(mutated.overallStatus).text : 'text-[#CBD5E1]'
              }`}
            >
              {mutated?.overallStatus ?? '—'}
            </span>
          </div>

          <WalletMockCard
            preview={mutated?.previewLayer.preview ?? null}
            status={mutated?.previewLayer.status ?? 'UNVERIFIABLE'}
            errorMessage={mutated?.previewLayer.errorMessage}
            deviceLabel="MUTATED · HARDWARE SCREEN"
            variant="mutated"
            blindSpotAlert={liveBlindSpotTriggered}
            frozenNotice={messageBytesChanged && previewTextIdentical}
          />
        </div>
      </section>

      {/* Collapsible Wire Hex Byte-Level Diff */}
      <details className="liquid-glass-studio rounded-[24px] overflow-hidden group">
        <summary className="px-5 py-4 flex items-center justify-between gap-3 cursor-pointer list-none hover:bg-white/[0.02] transition-colors">
          <span className="inline-flex items-center gap-2 font-display font-semibold text-base text-white">
            <ArrowLeftRight className="w-4 h-4 text-sky-300" />
            Byte-Level Wire HEX Diff
            <span
              className={`font-mono text-xs px-2.5 py-0.5 rounded-full border ${
                changedByteCount > 0
                  ? 'border-red-400/45 bg-red-500/12 text-red-300'
                  : 'border-white/12 bg-white/[0.04] text-[#94A3B8]'
              }`}
            >
              {changedByteCount} byte(s) differ
            </span>
          </span>
          <span className="font-mono text-xs text-[#94A3B8] group-open:hidden">Expand</span>
          <span className="font-mono text-xs text-[#94A3B8] hidden group-open:inline">Collapse</span>
        </summary>

        <div className="p-5 pt-2 grid grid-cols-1 lg:grid-cols-2 gap-4 border-t border-white/[0.08]">
          <div>
            <div className="font-mono text-xs uppercase text-[#94A3B8] mb-2">
              Baseline Wire Hex
            </div>
            <div className="rounded-2xl liquid-well p-4 font-mono text-xs text-[#94A3B8] break-all leading-relaxed max-h-40 overflow-y-auto">
              {baseHex || 'Loading baseline wire bytes...'}
            </div>
          </div>
          <div>
            <div className="font-mono text-xs uppercase text-[#94A3B8] mb-2">
              Mutated Wire Hex (Changed Bytes Highlighted)
            </div>
            <div
              key={`hex-${pulseKey}`}
              className="rounded-2xl liquid-well p-4 font-mono text-xs leading-relaxed max-h-40 overflow-y-auto animate-bytes-flash"
            >
              {hexTokens.length > 0 ? (
                <div className="flex flex-wrap gap-x-1 gap-y-0.5">
                  {hexTokens.map((tok) => (
                    <span
                      key={tok.index}
                      className={
                        tok.changed
                          ? 'bg-red-500/25 text-white rounded px-1 border-b border-red-400'
                          : 'text-[#94A3B8]'
                      }
                    >
                      {tok.byte}
                    </span>
                  ))}
                </div>
              ) : (
                <span className="text-[#94A3B8]">Loading mutated wire bytes...</span>
              )}
            </div>
          </div>
        </div>
      </details>

      {/* Automated Sweep Findings from Mutated Config */}
      {mutated && mutated.mutations.executed && mutated.mutations.findings.length > 0 && (
        <section className="liquid-glass-studio rounded-[28px] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2.5">
              <ShieldAlert className="w-4 h-4 text-sky-300" />
              <h3 className="font-display font-semibold text-lg text-white">
                Live <code className="font-mono text-emerald-300">--mutate</code> Sweep Results
              </h3>
            </div>
            <span className="font-mono text-xs px-3 py-1 rounded-full liquid-glass-pill text-[#CBD5E1]">
              BLIND SPOTS: {mutated.mutations.blindSpotCount}
            </span>
          </div>

          <div className="overflow-x-auto rounded-2xl liquid-well">
            <table className="w-full text-left border-collapse font-mono text-xs">
              <thead>
                <tr className="border-b border-white/[0.08] text-[11px] uppercase tracking-wider text-[#94A3B8] bg-white/[0.02]">
                  <th className="py-3.5 px-4">Target Field</th>
                  <th className="py-3.5 px-4">Mutation</th>
                  <th className="py-3.5 px-4">Msg Delta</th>
                  <th className="py-3.5 px-4">Preview Delta</th>
                  <th className="py-3.5 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {mutated.mutations.findings.map((f, idx) => {
                  const st = getStatusPalette(f.status);
                  return (
                    <tr key={`${f.targetField}-${idx}`} className="hover:bg-white/[0.025]">
                      <td className="py-3.5 px-4 text-white font-semibold">{f.targetField}</td>
                      <td className="py-3.5 px-4 text-[#CBD5E1] font-sans">{f.mutationDescription}</td>
                      <td className="py-3.5 px-4 text-[#CBD5E1]">
                        {f.baselineMessageValue} → {f.mutatedMessageValue}
                      </td>
                      <td className="py-3.5 px-4 text-[#94A3B8]">
                        {f.baselinePreviewValue ?? '—'} →{' '}
                        <span
                          className={
                            f.status === 'BLIND_SPOT' ? 'text-red-300 font-semibold' : 'text-emerald-300'
                          }
                        >
                          {f.mutatedPreviewValue ?? 'FROZEN / OMITTED'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] border ${st.bg} ${st.text} ${st.border}`}
                        >
                          {f.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
