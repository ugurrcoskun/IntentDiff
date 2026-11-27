'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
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
      ? 'border-[#F59E0B]/70 bg-[#F59E0B]/[0.08]'
      : 'border-[#EF4444]/70 bg-[#EF4444]/[0.08]';
  const activeBadge =
    dangerTone === 'amber'
      ? 'text-[#F59E0B] border-[#F59E0B]/50'
      : 'text-[#EF4444] border-[#EF4444]/50';

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={active}
      className={`text-left w-full p-3 border transition-all cursor-pointer flex items-start justify-between gap-3 ${
        active
          ? activeBorder
          : 'border-[#202630] bg-[#0B0E13] hover:border-[#343F4F]'
      }`}
    >
      <div className="min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#8792A1]">
            {category}
          </span>
          {active && (
            <span
              className={`font-mono text-[9px] uppercase px-1.5 py-0.2 border ${activeBadge}`}
            >
              ARMED
            </span>
          )}
        </div>
        <div className="font-mono text-xs font-semibold text-[#F3F4F0] leading-snug">
          {title}
        </div>
        <div className="font-mono text-[10px] text-[#9AA3AF] mt-0.5 leading-snug">
          {subtitle}
        </div>
      </div>

      {/* Crisp Square Mechanical Toggle */}
      <div
        className={`w-9 h-5 shrink-0 border flex items-center p-0.5 transition-colors mt-0.5 ${
          active
            ? dangerTone === 'amber'
              ? 'border-[#F59E0B] bg-[#F59E0B]/20 justify-end'
              : 'border-[#EF4444] bg-[#EF4444]/20 justify-end'
            : 'border-[#2E3744] bg-[#090B0E] justify-start'
        }`}
      >
        <div
          className={`w-3.5 h-3.5 ${
            active
              ? dangerTone === 'amber'
                ? 'bg-[#F59E0B]'
                : 'bg-[#EF4444]'
              : 'bg-[#646E7C]'
          }`}
        />
      </div>
    </button>
  );
}

export function BlindSpotLab({ initialFlow = 'swap.exactIn', initialFaults }: BlindSpotLabProps) {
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
  const baselineValues = new Map(baseline?.messageLayer.comparisons.map(({ field, actual }) => [field, actual]));
  const messageChanges = mutated?.messageLayer.comparisons.flatMap(({ field, label, actual }) => {
    const before = baselineValues.get(field);
    return before && actual && before !== actual ? [`${label} ${before} → ${actual}`] : [];
  }) ?? [];
  const comparisonDetail = loading ? 'Comparing the selected messages and previews.' :
    liveBlindSpotTriggered ? (messageChanges.join(' · ') || 'The compiled bytes changed and the Codama preview stayed the same.') :
    messageBytesChanged ? 'The unsigned message and its preview both changed.' :
    mutated && !previewTextIdentical ? 'The same message produced a different display.' :
    'Select a mutation to compare the two previews.';

  const hexTokens = diffHexBytes(mutHex, baseHex);
  const changedByteCount = hexTokens.filter((t) => t.changed).length;

  return (
    <div className="space-y-5 animate-reveal">
      {/* Lab Header & Flow Selector */}
      <section className="border border-[#202630] bg-[#0E1116] p-4 sm:p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#202630]">
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[#8792A1]">
              <FlaskConical className="w-3.5 h-3.5 text-[#22C55E]" />
              LIVE BLIND-SPOT MUTATION OSCILLOSCOPE
            </div>
            <h2 className="font-display font-bold text-lg sm:text-xl text-[#F3F4F0]">
              Mutate Transaction Bytes &amp; Inject IDL Faults Live
            </h2>
            <p className="text-xs text-[#9AA3AF] max-w-2xl">
              Every toggle executes real <code className="font-mono text-[#D7DCE2]">@solana/kit</code>{' '}
              compilation and <code className="font-mono text-[#D7DCE2]">@codama/dynamic-instructions</code>{' '}
              Clear Signing rendering via <code className="font-mono text-[#D7DCE2]">POST /api/analyze</code>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex border border-[#252D39] bg-[#090B0E]">
              <button
                type="button"
                onClick={() => setFlow('swap.exactIn')}
                className={`px-3 py-1.5 font-mono text-xs cursor-pointer transition-colors ${
                  flow === 'swap.exactIn'
                    ? 'bg-[#1D2430] text-[#F3F4F0]'
                    : 'text-[#9AA3AF] hover:text-[#F3F4F0]'
                }`}
              >
                swap.exactIn
              </button>
              <button
                type="button"
                onClick={() => setFlow('stake.withdraw')}
                className={`px-3 py-1.5 font-mono text-xs cursor-pointer transition-colors ${
                  flow === 'stake.withdraw'
                    ? 'bg-[#1D2430] text-[#F3F4F0]'
                    : 'text-[#9AA3AF] hover:text-[#F3F4F0]'
                }`}
              >
                stake.withdraw
              </button>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#252D39] bg-[#11151C] hover:border-[#F3F4F0]/50 font-mono text-xs text-[#9AA3AF] hover:text-[#F3F4F0] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Clean
            </button>
          </div>
        </div>

        {/* Interactive Mutation & Fault Control Deck */}
        <div className="pt-4">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#8792A1] flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              CONTROL DECK (5 LIVE MUTATORS)
            </span>
            <label className="inline-flex items-center gap-2 font-mono text-[11px] text-[#9AA3AF] cursor-pointer">
              <input
                type="checkbox"
                checked={runFullMutationSweep}
                onChange={(e) => setRunFullMutationSweep(e.target.checked)}
                className="accent-[#22C55E]"
              />
              Run full --mutate sweep
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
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
        <div className="border border-[#EF4444]/60 bg-[#EF4444]/10 p-4 font-mono text-xs text-[#EF4444]">
          {error}
        </div>
      )}

      {/* Signal Comparator Banner */}
      <section
        key={pulseKey}
        aria-live="polite"
        className={`reticle-box border p-4 sm:p-5 transition-colors ${
          liveBlindSpotTriggered
            ? 'border-[#EF4444] bg-[#EF4444]/[0.07] animate-blindspot'
            : messageBytesChanged && !previewTextIdentical
              ? 'border-[#22C55E]/50 bg-[#22C55E]/[0.06]'
              : 'border-[#252D39] bg-[#0E1116]'
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            {loading ? (
              <Loader2 className="w-5 h-5 text-[#9AA3AF] animate-spin shrink-0 mt-0.5" />
            ) : liveBlindSpotTriggered ? (
              <AlertOctagon className="w-5 h-5 text-[#EF4444] shrink-0 mt-0.5" />
            ) : messageBytesChanged ? (
              <CheckCircle2 className="w-5 h-5 text-[#22C55E] shrink-0 mt-0.5" />
            ) : (
              <Activity className="w-5 h-5 text-[#9AA3AF] shrink-0 mt-0.5" />
            )}

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`font-display font-bold text-sm sm:text-base tracking-tight ${
                    liveBlindSpotTriggered
                      ? 'text-[#EF4444]'
                      : messageBytesChanged
                        ? 'text-[#22C55E]'
                        : 'text-[#F3F4F0]'
                  }`}
                >
                  {liveBlindSpotTriggered
                    ? 'BLIND SPOT DETECTED // MESSAGE BYTES CHANGED · WALLET SCREEN FROZEN'
                    : messageBytesChanged && !previewTextIdentical
                      ? 'MESSAGE AND PREVIEW CHANGED'
                      : !messageBytesChanged && !previewTextIdentical && mutated
                        ? 'DISPLAY DRIFT DETECTED // MESSAGE IDENTICAL · PREVIEW ALTERED'
                        : 'CLEAN BASELINE // TOGGLE ANY MUTATOR ABOVE TO TEST'}
                </span>
              </div>
              <p className="font-mono text-[11px] text-[#C8CFD8] mt-1">
                {comparisonDetail}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 font-mono text-[11px]">
            <span
              className={`px-2 py-1 border ${
                messageBytesChanged
                  ? 'border-[#22C55E]/50 bg-[#22C55E]/10 text-[#22C55E]'
                  : 'border-[#252D39] bg-[#090B0E] text-[#9AA3AF]'
              }`}
            >
              BYTES: {messageBytesChanged ? `${changedByteCount} CHANGED` : 'IDENTICAL'}
            </span>
            <span
              className={`px-2 py-1 border ${
                previewTextIdentical && messageBytesChanged
                  ? 'border-[#EF4444]/60 bg-[#EF4444]/15 text-[#EF4444]'
                  : !previewTextIdentical
                    ? 'border-[#22C55E]/50 bg-[#22C55E]/10 text-[#22C55E]'
                    : 'border-[#252D39] bg-[#090B0E] text-[#9AA3AF]'
              }`}
            >
              PREVIEW: {previewTextIdentical ? 'IDENTICAL' : 'CHANGED'}
            </span>
          </div>
        </div>
      </section>

      {/* Side-by-Side Live Oscilloscope: BASELINE vs MUTATED */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* BASELINE PANEL */}
        <div className="border border-[#202630] bg-[#0E1116] flex flex-col">
          <div className="flex items-center justify-between px-4 py-3 border-b border-[#202630] bg-[#11151C]">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 bg-[#22C55E]" />
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F3F4F0]">
                BASELINE TRANSACTION (CONTROL)
              </span>
            </div>
            <span className="font-mono text-[10px] text-[#9AA3AF]">
              {baseline?.overallStatus ?? '—'}
            </span>
          </div>

          <div className="p-4 space-y-4 flex-1">
            <WalletMockCard
              preview={baseline?.previewLayer.preview ?? null}
              status={baseline?.previewLayer.status ?? 'UNVERIFIABLE'}
              errorMessage={baseline?.previewLayer.errorMessage}
              deviceLabel="BASELINE // CLEAR SIGNING SCREEN"
              variant="baseline"
              compact
            />

            <div>
              <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[#8792A1] mb-1.5">
                <span>BASELINE WIRE HEX</span>
                <span>{baseline?.messageLayer.decoded?.accounts.length ?? 0} ACCOUNTS</span>
              </div>
              <div className="border border-[#1E2530] bg-[#07090C] p-3 font-mono text-[11px] text-[#9AA3AF] break-all leading-relaxed max-h-32 overflow-y-auto">
                {baseHex || 'Loading baseline wire bytes...'}
              </div>
            </div>
          </div>
        </div>

        {/* MUTATED PANEL */}
        <div
          className={`border bg-[#0E1116] flex flex-col ${
            liveBlindSpotTriggered ? 'border-[#EF4444]/75' : 'border-[#202630]'
          }`}
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-[#202630] bg-[#11151C]">
            <div className="flex items-center gap-2">
              <Zap
                className={`w-3.5 h-3.5 ${
                  liveBlindSpotTriggered ? 'text-[#EF4444]' : 'text-[#F59E0B]'
                }`}
              />
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F3F4F0]">
                MUTATED / FAULT-INJECTED TRANSACTION
              </span>
            </div>
            <span
              className={`font-mono text-[10px] uppercase ${
                mutated ? getStatusPalette(mutated.overallStatus).text : 'text-[#9AA3AF]'
              }`}
            >
              {mutated?.overallStatus ?? '—'}
            </span>
          </div>

          <div className="p-4 space-y-4 flex-1">
            <WalletMockCard
              preview={mutated?.previewLayer.preview ?? null}
              status={mutated?.previewLayer.status ?? 'UNVERIFIABLE'}
              errorMessage={mutated?.previewLayer.errorMessage}
              deviceLabel="MUTATED // CLEAR SIGNING SCREEN"
              variant="mutated"
              blindSpotAlert={liveBlindSpotTriggered}
              frozenNotice={messageBytesChanged && previewTextIdentical}
              compact
            />

            <div>
              <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[#8792A1] mb-1.5">
                <span className="flex items-center gap-1.5">
                  <ArrowLeftRight className="w-3 h-3" />
                  MUTATED WIRE HEX (DIFF HIGHLIGHTED)
                </span>
                <span className={changedByteCount > 0 ? 'text-[#EF4444]' : 'text-[#8792A1]'}>
                  {changedByteCount} BYTE(S) DIFFER
                </span>
              </div>
              <div
                key={`hex-${pulseKey}`}
                className="border border-[#1E2530] bg-[#07090C] p-3 font-mono text-[11px] leading-relaxed max-h-32 overflow-y-auto animate-bytes-flash"
              >
                {hexTokens.length > 0 ? (
                  <div className="flex flex-wrap gap-x-1 gap-y-0.5">
                    {hexTokens.map((tok) => (
                      <span
                        key={tok.index}
                        className={
                          tok.changed
                            ? 'bg-[#EF4444]/25 text-[#F3F4F0] border-b border-[#EF4444] px-0.5'
                            : 'text-[#7F8A98]'
                        }
                      >
                        {tok.byte}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span className="text-[#8792A1]">Loading mutated wire bytes...</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Automated Sweep Findings from Mutated Config */}
      {mutated && mutated.mutations.executed && mutated.mutations.findings.length > 0 && (
        <section className="border border-[#202630] bg-[#0E1116] p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-[#9AA3AF]" />
              <h3 className="font-display font-bold text-sm text-[#F3F4F0]">
                Live `--mutate` Sweep Under Active IDL Configuration
              </h3>
            </div>
            <span className="font-mono text-[10px] text-[#9AA3AF]">
              BLIND SPOTS: {mutated.mutations.blindSpotCount}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse font-mono text-xs">
              <thead>
                <tr className="border-b border-[#202630] text-[10px] uppercase tracking-wider text-[#8792A1]">
                  <th className="py-2 pr-3">Target Field</th>
                  <th className="py-2 px-3">Mutation</th>
                  <th className="py-2 px-3">Msg Delta</th>
                  <th className="py-2 px-3">Preview Delta</th>
                  <th className="py-2 pl-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A2029]">
                {mutated.mutations.findings.map((f, idx) => {
                  const st = getStatusPalette(f.status);
                  return (
                    <tr key={`${f.targetField}-${idx}`} className="hover:bg-[#121720]/70">
                      <td className="py-2.5 pr-3 text-[#F3F4F0] font-semibold">
                        {f.targetField}
                      </td>
                      <td className="py-2.5 px-3 text-[#9AA3AF]">
                        {f.mutationDescription}
                      </td>
                      <td className="py-2.5 px-3 text-[#D7DCE2]">
                        {f.baselineMessageValue} → {f.mutatedMessageValue}
                      </td>
                      <td className="py-2.5 px-3 text-[#9AA3AF]">
                        {f.baselinePreviewValue ?? '—'} →{' '}
                        <span className={f.status === 'BLIND_SPOT' ? 'text-[#EF4444]' : 'text-[#22C55E]'}>
                          {f.mutatedPreviewValue ?? 'IDENTICAL / OMITTED'}
                        </span>
                      </td>
                      <td className="py-2.5 pl-3 text-right">
                        <span
                          className={`inline-block px-2 py-0.5 text-[10px] border ${st.bg} ${st.text} ${st.border}`}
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
