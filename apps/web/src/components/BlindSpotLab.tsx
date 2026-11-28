'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  AlertOctagon,
  ArrowLeftRight,
  CheckCircle2,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import type {
  AnalyzeApiResponse,
  FaultInjection,
  FlowKind,
  IntentDiffReport,
} from '@/lib/types';
import { base64ToHex, diffHexBytes } from '@/lib/format';
import { WalletMockCard } from './WalletMockCard';

interface BlindSpotLabProps {
  initialFlow?: FlowKind;
  initialFaults?: FaultInjection;
}

const ALT_RECIPIENT = 'HWNak36NDrCwmJWm3zaDPsyHk4hyc5SXrw43Ekc3s2Ev';
const EXTRA_SIGNER = 'BvLrDFbnJBU1NB14Bp7XSKzDGGL3X2nSRemy2n39bqmi';

function IosToggleRow({
  active,
  onToggle,
  title,
  subtitle,
  tone = 'red',
}: {
  active: boolean;
  onToggle: () => void;
  title: string;
  subtitle: string;
  tone?: 'red' | 'amber';
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={active}
      className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-white/[0.03] transition-colors cursor-pointer"
    >
      <div className="min-w-0">
        <div className="font-sans text-[14px] font-medium text-white leading-snug">
          {title}
        </div>
        <div className="font-sans text-xs text-[#A1A1A6] mt-0.5 leading-snug">
          {subtitle}
        </div>
      </div>

      {/* Authentic Apple iOS Sliding Switch */}
      <div
        className={`w-12 h-7 rounded-full shrink-0 p-[2px] flex items-center transition-colors ${
          active
            ? tone === 'amber'
              ? 'bg-[#FF9F0A] justify-end'
              : 'bg-[#FF453A] justify-end'
            : 'bg-white/[0.16] justify-start'
        }`}
      >
        <motion.div
          layout
          transition={{ type: 'spring', stiffness: 520, damping: 32 }}
          className="w-6 h-6 rounded-full bg-white shadow-[0_2px_6px_rgba(0,0,0,0.35)]"
        />
      </div>
    </button>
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
          runMutations: true,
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

  const hexTokens = diffHexBytes(mutHex, baseHex);
  const changedByteCount = hexTokens.filter((t) => t.changed).length;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Clean Apple Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl sm:text-[46px] leading-[1.02] tracking-[-0.025em] text-white">
            Mutation <em className="italic font-normal text-[#D3CFF4]">Lab</em>
          </h1>
          <p className="text-[15px] text-[#A1A1A6] mt-1">
            Flip any switch to mutate the real Solana message and see if the wallet screen hides it.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <div className="inline-flex p-1 rounded-xl bg-[#121216] border border-white/[0.08]">
            {(['swap.exactIn', 'stake.withdraw'] as FlowKind[]).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFlow(f)}
                className={`px-3.5 py-1.5 rounded-lg font-mono text-xs cursor-pointer transition-colors ${
                  flow === f
                    ? 'bg-white/14 text-white'
                    : 'text-[#A1A1A6] hover:text-white'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#121216] border border-white/[0.08] hover:border-white/20 font-sans text-xs font-medium text-[#D1D1D6] hover:text-white cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-[#FF453A]/45 bg-[#FF453A]/10 p-4 font-sans text-sm text-[#FFD0CD]">
          {error}
        </div>
      )}

      {/* Calm Live Result Pill Banner */}
      <section
        key={pulseKey}
        aria-live="polite"
        className={`rounded-[24px] px-5 py-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
          liveBlindSpotTriggered
            ? 'border-[#FF453A]/60 bg-[#FF453A]/[0.1]'
            : messageBytesChanged && !previewTextIdentical
              ? 'border-[#30D158]/45 bg-[#30D158]/[0.08]'
              : 'border-white/[0.09] bg-[#121216]'
        }`}
      >
        <div className="flex items-center gap-3">
          {loading ? (
            <Loader2 className="w-5 h-5 text-[#A1A1A6] animate-spin shrink-0" />
          ) : liveBlindSpotTriggered ? (
            <AlertOctagon className="w-5 h-5 text-[#FF453A] shrink-0" />
          ) : messageBytesChanged ? (
            <CheckCircle2 className="w-5 h-5 text-[#30D158] shrink-0" />
          ) : (
            <Activity className="w-5 h-5 text-[#A1A1A6] shrink-0" />
          )}

          <div>
            <div
              className={`font-display font-semibold text-base ${
                liveBlindSpotTriggered
                  ? 'text-[#FF453A]'
                  : messageBytesChanged
                    ? 'text-[#30D158]'
                    : 'text-white'
              }`}
            >
              {liveBlindSpotTriggered
                ? 'Blind spot triggered — bytes changed while wallet screen stayed frozen'
                : messageBytesChanged && !previewTextIdentical
                  ? 'Safe — both the signed message and wallet screen updated'
                  : !messageBytesChanged && !previewTextIdentical && mutated
                    ? 'Display drift — message stayed identical while screen changed'
                    : 'Clean baseline — flip a switch below to test'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 font-mono text-xs shrink-0">
          <span className="px-3 py-1 rounded-full bg-black/45 border border-white/10 text-[#D1D1D6]">
            {messageBytesChanged ? `${changedByteCount} bytes changed` : '0 bytes changed'}
          </span>
        </div>
      </section>

      {/* Main macOS Settings Grid: Left iOS Toggle List, Right Mutated vs Baseline Screens */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Authentic iOS Grouped Settings Switch List */}
        <div className="lg:col-span-5 rounded-[26px] bg-[#121216] border border-white/[0.09] overflow-hidden divide-y divide-white/[0.06]">
          <div className="px-5 py-3.5 bg-white/[0.02] font-sans text-xs font-medium text-[#A1A1A6]">
            Fault &amp; Mutation Controls
          </div>
          <IosToggleRow
            active={mutateMinOut}
            onToggle={() => setMutateMinOut((v) => !v)}
            title={flow === 'swap.exactIn' ? 'Cut min output by 50%' : 'Multiply withdraw 10x'}
            subtitle={flow === 'swap.exactIn' ? '0.62 SOL → 0.31 SOL in tx' : '1.5 SOL → 15 SOL in tx'}
          />
          <IosToggleRow
            active={hideWithSkipAlways}
            onToggle={() => setHideWithSkipAlways((v) => !v)}
            title='Hide field with skip: "always"'
            subtitle="Omit the mutated field from the Codama hardware prompt"
          />
          <IosToggleRow
            active={mutateRecipient}
            onToggle={() => setMutateRecipient((v) => !v)}
            title="Redirect recipient address"
            subtitle="Swap recipient to HWNak3…s2Ev"
          />
          <IosToggleRow
            active={corruptDecimals}
            onToggle={() => setCorruptDecimals((v) => !v)}
            title="Corrupt decimals (9 → 8)"
            subtitle="Display 6.2 SOL instead of 0.62 SOL"
            tone="amber"
          />
          <IosToggleRow
            active={injectExtraSigner}
            onToggle={() => setInjectExtraSigner((v) => !v)}
            title="Inject extra hidden signer"
            subtitle="Append unauthorized signer BvLr…bqmi"
            tone="amber"
          />
        </div>

        {/* Right: Clean Side-by-Side Apple Wallet Comparison */}
        <div className="lg:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2.5">
            <div className="px-1 font-sans text-xs font-medium text-[#A1A1A6]">
              Baseline (Expected)
            </div>
            <WalletMockCard
              preview={baseline?.previewLayer.preview ?? null}
              status={baseline?.previewLayer.status ?? 'UNVERIFIABLE'}
              errorMessage={baseline?.previewLayer.errorMessage}
              deviceLabel="Baseline Screen"
              variant="baseline"
              compact
            />
          </div>

          <div className="space-y-2.5">
            <div className="px-1 font-sans text-xs font-medium text-[#A1A1A6]">
              Mutated Output
            </div>
            <WalletMockCard
              preview={mutated?.previewLayer.preview ?? null}
              status={mutated?.previewLayer.status ?? 'UNVERIFIABLE'}
              errorMessage={mutated?.previewLayer.errorMessage}
              deviceLabel="Mutated Screen"
              variant="mutated"
              blindSpotAlert={liveBlindSpotTriggered}
              frozenNotice={messageBytesChanged && previewTextIdentical}
              compact
            />
          </div>
        </div>
      </div>

      {/* Collapsible Wire HEX Diff */}
      <details className="rounded-[24px] bg-[#111115] border border-white/[0.08] overflow-hidden group">
        <summary className="px-6 py-4 flex items-center justify-between gap-3 cursor-pointer list-none hover:bg-white/[0.025]">
          <span className="inline-flex items-center gap-2.5 font-sans text-sm font-medium text-white">
            <ArrowLeftRight className="w-4 h-4 text-[#A1A1A6]" />
            Inspect Byte-Level Wire HEX Diff ({changedByteCount} changed)
          </span>
          <span className="font-sans text-xs text-[#A1A1A6] group-open:hidden">Show</span>
          <span className="font-sans text-xs text-[#A1A1A6] hidden group-open:inline">Hide</span>
        </summary>

        <div className="p-5 pt-3 grid grid-cols-1 lg:grid-cols-2 gap-4 border-t border-white/[0.06]">
          <div className="rounded-2xl bg-[#09090C] border border-white/[0.07] p-4 font-mono text-xs text-[#A1A1A6] break-all leading-relaxed max-h-36 overflow-y-auto">
            {baseHex || 'Loading baseline wire bytes...'}
          </div>
          <div
            key={`hex-${pulseKey}`}
            className="rounded-2xl bg-[#09090C] border border-white/[0.07] p-4 font-mono text-xs leading-relaxed max-h-36 overflow-y-auto animate-bytes-flash"
          >
            <div className="flex flex-wrap gap-x-1 gap-y-0.5">
              {hexTokens.map((tok) => (
                <span
                  key={tok.index}
                  className={
                    tok.changed
                      ? 'bg-[#FF453A]/25 text-white rounded px-1 border-b border-[#FF453A]'
                      : 'text-[#8E8E93]'
                  }
                >
                  {tok.byte}
                </span>
              ))}
            </div>
          </div>
        </div>
      </details>
    </div>
  );
}
