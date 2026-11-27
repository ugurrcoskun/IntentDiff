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
      ? 'border-amber-400/55 bg-amber-500/[0.1]'
      : 'border-red-400/55 bg-red-500/[0.1]';
  const activeBadge =
    dangerTone === 'amber'
      ? 'text-amber-300 border-amber-400/45 bg-amber-500/15'
      : 'text-red-300 border-red-400/45 bg-red-500/15';

  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.985 }}
      onClick={onToggle}
      aria-pressed={active}
      className={`text-left w-full p-4 rounded-2xl border transition-all cursor-pointer flex items-start justify-between gap-3 ${
        active
          ? activeBorder
          : 'border-white/[0.08] bg-black/35 hover:border-white/20 hover:bg-white/[0.04]'
      }`}
    >
      <div className="min-w-0">
        <div className="flex items-center gap-2 mb-1.5">
          <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#64748B]">
            {category}
          </span>
          {active && (
            <span
              className={`font-mono text-[9px] uppercase px-2 py-0.5 rounded-full border ${activeBadge}`}
            >
              ARMED
            </span>
          )}
        </div>
        <div className="font-display text-[13px] font-semibold text-white leading-snug">
          {title}
        </div>
        <div className="font-mono text-[10px] text-[#94A3B8] mt-1 leading-snug">
          {subtitle}
        </div>
      </div>

      {/* Apple iOS Liquid Glass Spring Toggle */}
      <div
        className={`w-10 h-6 rounded-full shrink-0 border flex items-center p-0.5 transition-colors mt-0.5 ${
          active
            ? dangerTone === 'amber'
              ? 'border-amber-400/70 bg-amber-500/30 justify-end'
              : 'border-red-400/70 bg-red-500/30 justify-end'
            : 'border-white/15 bg-black/50 justify-start'
        }`}
      >
        <motion.div
          layout
          transition={{ type: 'spring', stiffness: 500, damping: 32 }}
          className={`w-4 h-4 rounded-full shadow-sm ${
            active
              ? dangerTone === 'amber'
                ? 'bg-amber-300'
                : 'bg-red-300'
              : 'bg-[#64748B]'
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
          : 'Toggle any mutator above to test live Clear Signing resilience.';

  const hexTokens = diffHexBytes(mutHex, baseHex);
  const changedByteCount = hexTokens.filter((t) => t.changed).length;

  return (
    <div className="space-y-6">
      {/* Lab Header & Flow Selector */}
      <section className="liquid-glass rounded-[28px] p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-white/[0.08]">
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-emerald-400">
              <FlaskConical className="w-3.5 h-3.5" />
              LIVE BLIND-SPOT MUTATION OSCILLOSCOPE
            </div>
            <h2 className="font-display font-bold text-2xl text-white tracking-[-0.02em]">
              Mutate Transaction Bytes &amp; Inject IDL Faults Live
            </h2>
            <p className="text-xs sm:text-sm text-[#94A3B8] max-w-2xl">
              Every toggle executes real <code className="font-mono text-white">@solana/kit</code>{' '}
              compilation and{' '}
              <code className="font-mono text-white">@codama/dynamic-instructions</code> rendering.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="inline-flex p-1 rounded-full bg-black/45 border border-white/10">
              {(['swap.exactIn', 'stake.withdraw'] as FlowKind[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFlow(f)}
                  className={`px-3.5 py-1.5 rounded-full font-mono text-xs cursor-pointer transition-colors ${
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
              className="liquid-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-sans text-xs font-medium cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Clean
            </button>
          </div>
        </div>

        {/* Interactive Mutation & Fault Control Deck */}
        <div className="pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#64748B] flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              CONTROL DECK (5 LIVE MUTATORS)
            </span>
            <label className="inline-flex items-center gap-2 font-mono text-[11px] text-[#94A3B8] cursor-pointer">
              <input
                type="checkbox"
                checked={runFullMutationSweep}
                onChange={(e) => setRunFullMutationSweep(e.target.checked)}
                className="accent-emerald-400 rounded"
              />
              Run full --mutate sweep
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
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
                  ? '0.62 SOL → 0.31 SOL in tx'
                  : '1.5 SOL → 15 SOL in tx'
              }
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
              title="Decimals 9 → 8"
              subtitle="10x display scale drift (6.2 SOL)"
              dangerTone="amber"
            />
            <ToggleSwitchCard
              active={hideWithSkipAlways}
              onToggle={() => setHideWithSkipAlways((v) => !v)}
              category="IDL"
              title='IDL skip: "always"'
              subtitle={`Omit ${
                mutateRecipient && !mutateMinOut
                  ? 'recipient'
                  : flow === 'swap.exactIn'
                    ? 'minAmountOut'
                    : 'amount'
              } from preview`}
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
        <div className="rounded-2xl border border-red-400/50 bg-red-500/10 p-4 font-mono text-xs text-red-200">
          {error}
        </div>
      )}

      {/* Signal Comparator Banner */}
      <section
        key={pulseKey}
        aria-live="polite"
        className={`rounded-[24px] p-5 border transition-all ${
          liveBlindSpotTriggered
            ? 'border-red-400/70 bg-red-500/[0.1] animate-blindspot'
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
                className={`font-display font-bold text-base sm:text-lg tracking-[-0.015em] ${
                  liveBlindSpotTriggered
                    ? 'text-red-300'
                    : messageBytesChanged
                      ? 'text-emerald-300'
                      : 'text-white'
                }`}
              >
                {liveBlindSpotTriggered
                  ? 'BLIND SPOT DETECTED · Message Bytes Changed, Wallet Screen Frozen'
                  : messageBytesChanged && !previewTextIdentical
                    ? 'Safe: Message and Hardware Preview Both Updated'
                    : !messageBytesChanged && !previewTextIdentical && mutated
                      ? 'DISPLAY DRIFT DETECTED · Message Identical, Preview Altered'
                      : 'Clean Baseline · Toggle Any Mutator Above to Test'}
              </span>
              <p className="font-mono text-xs text-[#CBD5E1] mt-1">{comparisonDetail}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 font-mono text-[11px]">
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
              PREVIEW: {previewTextIdentical ? 'IDENTICAL' : 'CHANGED'}
            </span>
          </div>
        </div>
      </section>

      {/* Side-by-Side Live Oscilloscope: BASELINE vs MUTATED */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* BASELINE PANEL */}
        <div className="liquid-glass-studio rounded-[26px] flex flex-col overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.08] bg-white/[0.02]">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span className="font-display font-semibold text-sm text-white">
                Baseline Transaction (Control)
              </span>
            </div>
            <span className="font-mono text-[10px] px-2.5 py-0.5 rounded-full bg-white/[0.05] border border-white/10 text-[#94A3B8]">
              {baseline?.overallStatus ?? '—'}
            </span>
          </div>

          <div className="p-5 space-y-4 flex-1">
            <WalletMockCard
              preview={baseline?.previewLayer.preview ?? null}
              status={baseline?.previewLayer.status ?? 'UNVERIFIABLE'}
              errorMessage={baseline?.previewLayer.errorMessage}
              deviceLabel="BASELINE · CLEAR SIGNING SCREEN"
              variant="baseline"
              compact
            />

            <div>
              <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[#64748B] mb-2">
                <span>BASELINE WIRE HEX</span>
                <span>{baseline?.messageLayer.decoded?.accounts.length ?? 0} ACCOUNTS</span>
              </div>
              <div className="rounded-2xl liquid-well p-3.5 font-mono text-[11px] text-[#94A3B8] break-all leading-relaxed max-h-32 overflow-y-auto">
                {baseHex || 'Loading baseline wire bytes...'}
              </div>
            </div>
          </div>
        </div>

        {/* MUTATED PANEL */}
        <div
          className={`liquid-glass-studio rounded-[26px] flex flex-col overflow-hidden ${
            liveBlindSpotTriggered ? 'border-red-400/60' : ''
          }`}
        >
          <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.08] bg-white/[0.02]">
            <div className="flex items-center gap-2">
              <Zap
                className={`w-4 h-4 ${
                  liveBlindSpotTriggered ? 'text-red-400' : 'text-amber-400'
                }`}
              />
              <span className="font-display font-semibold text-sm text-white">
                Mutated / Fault-Injected Transaction
              </span>
            </div>
            <span
              className={`font-mono text-[10px] uppercase px-2.5 py-0.5 rounded-full border border-white/10 bg-white/[0.04] ${
                mutated ? getStatusPalette(mutated.overallStatus).text : 'text-[#94A3B8]'
              }`}
            >
              {mutated?.overallStatus ?? '—'}
            </span>
          </div>

          <div className="p-5 space-y-4 flex-1">
            <WalletMockCard
              preview={mutated?.previewLayer.preview ?? null}
              status={mutated?.previewLayer.status ?? 'UNVERIFIABLE'}
              errorMessage={mutated?.previewLayer.errorMessage}
              deviceLabel="MUTATED · CLEAR SIGNING SCREEN"
              variant="mutated"
              blindSpotAlert={liveBlindSpotTriggered}
              frozenNotice={messageBytesChanged && previewTextIdentical}
              compact
            />

            <div>
              <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[#64748B] mb-2">
                <span className="flex items-center gap-1.5">
                  <ArrowLeftRight className="w-3 h-3" />
                  MUTATED WIRE HEX (DIFF HIGHLIGHTED)
                </span>
                <span className={changedByteCount > 0 ? 'text-red-300' : 'text-[#64748B]'}>
                  {changedByteCount} BYTE(S) DIFFER
                </span>
              </div>
              <div
                key={`hex-${pulseKey}`}
                className="rounded-2xl liquid-well p-3.5 font-mono text-[11px] leading-relaxed max-h-32 overflow-y-auto animate-bytes-flash"
              >
                {hexTokens.length > 0 ? (
                  <div className="flex flex-wrap gap-x-1 gap-y-0.5">
                    {hexTokens.map((tok) => (
                      <span
                        key={tok.index}
                        className={
                          tok.changed
                            ? 'bg-red-500/25 text-white rounded px-1 border-b border-red-400'
                            : 'text-[#64748B]'
                        }
                      >
                        {tok.byte}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span className="text-[#64748B]">Loading mutated wire bytes...</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Automated Sweep Findings from Mutated Config */}
      {mutated && mutated.mutations.executed && mutated.mutations.findings.length > 0 && (
        <section className="liquid-glass-studio rounded-[26px] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2.5">
              <ShieldAlert className="w-4 h-4 text-sky-300" />
              <h3 className="font-display font-semibold text-base text-white">
                Live <code className="font-mono text-emerald-300">--mutate</code> Sweep Under Active IDL
              </h3>
            </div>
            <span className="font-mono text-[11px] px-3 py-1 rounded-full liquid-glass-pill text-[#94A3B8]">
              BLIND SPOTS: {mutated.mutations.blindSpotCount}
            </span>
          </div>

          <div className="overflow-x-auto rounded-2xl liquid-well">
            <table className="w-full text-left border-collapse font-mono text-xs">
              <thead>
                <tr className="border-b border-white/[0.08] text-[10px] uppercase tracking-wider text-[#64748B] bg-white/[0.02]">
                  <th className="py-3 px-4">Target Field</th>
                  <th className="py-3 px-4">Mutation</th>
                  <th className="py-3 px-4">Msg Delta</th>
                  <th className="py-3 px-4">Preview Delta</th>
                  <th className="py-3 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {mutated.mutations.findings.map((f, idx) => {
                  const st = getStatusPalette(f.status);
                  return (
                    <tr key={`${f.targetField}-${idx}`} className="hover:bg-white/[0.025]">
                      <td className="py-3 px-4 text-white font-semibold">{f.targetField}</td>
                      <td className="py-3 px-4 text-[#94A3B8]">{f.mutationDescription}</td>
                      <td className="py-3 px-4 text-[#CBD5E1]">
                        {f.baselineMessageValue} → {f.mutatedMessageValue}
                      </td>
                      <td className="py-3 px-4 text-[#94A3B8]">
                        {f.baselinePreviewValue ?? '—'} →{' '}
                        <span
                          className={
                            f.status === 'BLIND_SPOT' ? 'text-red-300 font-semibold' : 'text-emerald-300'
                          }
                        >
                          {f.mutatedPreviewValue ?? 'IDENTICAL / OMITTED'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] border ${st.bg} ${st.text} ${st.border}`}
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
