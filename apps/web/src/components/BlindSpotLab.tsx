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
import { useLocale } from '@/lib/i18n';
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
      className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-black/[0.025] transition-colors cursor-pointer"
    >
      <div className="min-w-0">
        <div className="font-sans text-[14px] font-semibold text-[#0A0A0D] leading-snug">
          {title}
        </div>
        <div className="font-sans text-xs text-[#52525B] mt-0.5 leading-snug">
          {subtitle}
        </div>
      </div>

      {/* Authentic Apple iOS Light Sliding Switch */}
      <div
        className={`w-12 h-7 rounded-full shrink-0 p-[2px] flex items-center transition-colors ${
          active
            ? tone === 'amber'
              ? 'bg-[#F59E0B] justify-end'
              : 'bg-[#DC2626] justify-end'
            : 'bg-black/[0.15] justify-start'
        }`}
      >
        <motion.div
          layout
          transition={{ type: 'spring', stiffness: 520, damping: 32 }}
          className="w-6 h-6 rounded-full bg-white shadow-[0_2px_6px_rgba(0,0,0,0.25)]"
        />
      </div>
    </button>
  );
}

export function BlindSpotLab({
  initialFlow = 'swap.exactIn',
  initialFaults,
}: BlindSpotLabProps) {
  const { locale } = useLocale();
  const isTr = locale === 'tr';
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
    <div className="space-y-6">
      {/* Editorial Serif Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl sm:text-[46px] leading-[1.02] tracking-[-0.025em] text-[#0A0A0D]">
            {isTr ? (
              <>
                Mutasyon <em className="italic font-normal">Laboratuvarı</em>
              </>
            ) : (
              <>
                Mutation <em className="italic font-normal">Lab</em>
              </>
            )}
          </h1>
          <p className="text-[15px] text-[#52525B] mt-1.5">
            {isTr
              ? 'Gerçek Solana mesajını bozmak için herhangi bir anahtarı çevirin ve cüzdan ekranının bunu gizleyip gizlemediğini görün.'
              : 'Flip any switch to mutate the real Solana message and see if the wallet screen hides it.'}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <div className="inline-flex p-1 rounded-xl bg-black/[0.045] border border-black/[0.06]">
            {(['swap.exactIn', 'stake.withdraw'] as FlowKind[]).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFlow(f)}
                className={`px-3.5 py-1.5 rounded-lg font-mono text-xs cursor-pointer transition-colors ${
                  flow === f
                    ? 'bg-white text-[#0A0A0D] shadow-xs font-semibold'
                    : 'text-[#52525B] hover:text-[#0A0A0D]'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="apple-btn-light inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-sans text-xs font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {isTr ? 'Sıfırla' : 'Reset'}
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 font-sans text-sm text-red-800">
          {error}
        </div>
      )}

      {/* Calm Live Result Pill Banner */}
      <section
        key={pulseKey}
        aria-live="polite"
        className={`rounded-[24px] px-5 py-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
          liveBlindSpotTriggered
            ? 'border-red-200 bg-red-50'
            : messageBytesChanged && !previewTextIdentical
              ? 'border-emerald-200 bg-emerald-50'
              : 'apple-glass-light'
        }`}
      >
        <div className="flex items-center gap-3">
          {loading ? (
            <Loader2 className="w-5 h-5 text-[#52525B] animate-spin shrink-0" />
          ) : liveBlindSpotTriggered ? (
            <AlertOctagon className="w-5 h-5 text-red-600 shrink-0" />
          ) : messageBytesChanged ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : (
            <Activity className="w-5 h-5 text-[#52525B] shrink-0" />
          )}

          <div
            className={`font-sans font-semibold text-sm sm:text-base ${
              liveBlindSpotTriggered
                ? 'text-red-800'
                : messageBytesChanged
                  ? 'text-emerald-900'
                  : 'text-[#0A0A0D]'
            }`}
          >
            {liveBlindSpotTriggered
              ? isTr
                ? 'Kör nokta tetiklendi — byte’lar değişti ama cüzdan ekranı sabit kaldı'
                : 'Blind spot triggered — bytes changed while wallet screen stayed frozen'
              : messageBytesChanged && !previewTextIdentical
                ? isTr
                  ? 'Güvenli — hem imzalanan mesaj hem de cüzdan ekranı güncellendi'
                  : 'Safe — both the signed message and wallet screen updated'
                : !messageBytesChanged && !previewTextIdentical && mutated
                  ? isTr
                    ? 'Gösterim kayması — mesaj aynı kaldı ama cüzdan ekranı değişti'
                    : 'Display drift — message stayed identical while screen changed'
                  : isTr
                    ? 'Temiz baz durum — test etmek için soldaki anahtarlardan birini açın'
                    : 'Clean baseline — flip a switch below to test'}
          </div>
        </div>

        <span className="px-3 py-1 rounded-full bg-white/80 border border-black/[0.08] font-mono text-xs text-[#3F3F46] shrink-0 self-start sm:self-auto">
          {messageBytesChanged
            ? `${changedByteCount} ${isTr ? 'byte değişti' : 'bytes changed'}`
            : isTr
              ? '0 byte değişti'
              : '0 bytes changed'}
        </span>
      </section>

      {/* Main macOS Light Settings Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 apple-glass-light rounded-[26px] overflow-hidden divide-y divide-black/[0.06]">
          <div className="px-5 py-3.5 bg-black/[0.02] font-sans text-xs font-semibold text-[#52525B]">
            {isTr ? 'Hata & Mutasyon Kontrolleri' : 'Fault & Mutation Controls'}
          </div>
          <IosToggleRow
            active={mutateMinOut}
            onToggle={() => setMutateMinOut((v) => !v)}
            title={
              flow === 'swap.exactIn'
                ? isTr
                  ? 'Minimum çıktıyı %50 düşür'
                  : 'Cut min output by 50%'
                : isTr
                  ? 'Çekim tutarını 10 katına çıkar'
                  : 'Multiply withdraw 10x'
            }
            subtitle={
              flow === 'swap.exactIn'
                ? isTr
                  ? 'İşlemde 0.62 SOL → 0.31 SOL'
                  : '0.62 SOL → 0.31 SOL in tx'
                : isTr
                  ? 'İşlemde 1.5 SOL → 15 SOL'
                  : '1.5 SOL → 15 SOL in tx'
            }
          />
          <IosToggleRow
            active={hideWithSkipAlways}
            onToggle={() => setHideWithSkipAlways((v) => !v)}
            title={
              isTr ? 'Alanı skip: "always" ile gizle' : 'Hide field with skip: "always"'
            }
            subtitle={
              isTr
                ? 'Mutasyona uğrayan alanı Codama cüzdan ekranından kaldır'
                : 'Omit the mutated field from the Codama hardware prompt'
            }
          />
          <IosToggleRow
            active={mutateRecipient}
            onToggle={() => setMutateRecipient((v) => !v)}
            title={isTr ? 'Alıcı adresini değiştir' : 'Redirect recipient address'}
            subtitle={
              isTr ? 'Alıcıyı HWNak3…s2Ev adresine yönlendir' : 'Swap recipient to HWNak3…s2Ev'
            }
          />
          <IosToggleRow
            active={corruptDecimals}
            onToggle={() => setCorruptDecimals((v) => !v)}
            title={isTr ? 'Ondalık basamağı boz (9 → 8)' : 'Corrupt decimals (9 → 8)'}
            subtitle={
              isTr
                ? '0.62 SOL yerine 6.2 SOL göster'
                : 'Display 6.2 SOL instead of 0.62 SOL'
            }
            tone="amber"
          />
          <IosToggleRow
            active={injectExtraSigner}
            onToggle={() => setInjectExtraSigner((v) => !v)}
            title={isTr ? 'Gizli ekstra imzacı ekle' : 'Inject extra hidden signer'}
            subtitle={
              isTr
                ? 'Yetkisiz BvLr…bqmi imzacısını ekle'
                : 'Append unauthorized signer BvLr…bqmi'
            }
            tone="amber"
          />
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <div className="px-1 font-sans text-xs font-semibold text-[#52525B]">
              {isTr ? 'Baz Durum (Beklenen)' : 'Baseline (Expected)'}
            </div>
            <WalletMockCard
              preview={baseline?.previewLayer.preview ?? null}
              status={baseline?.previewLayer.status ?? 'UNVERIFIABLE'}
              errorMessage={baseline?.previewLayer.errorMessage}
              deviceLabel={isTr ? 'Baz Ekran' : 'Baseline Screen'}
              variant="baseline"
              compact
            />
          </div>

          <div className="space-y-2">
            <div className="px-1 font-sans text-xs font-semibold text-[#52525B]">
              {isTr ? 'Mutasyonlu Çıktı' : 'Mutated Output'}
            </div>
            <WalletMockCard
              preview={mutated?.previewLayer.preview ?? null}
              status={mutated?.previewLayer.status ?? 'UNVERIFIABLE'}
              errorMessage={mutated?.previewLayer.errorMessage}
              deviceLabel={isTr ? 'Mutasyon Ekranı' : 'Mutated Screen'}
              variant="mutated"
              blindSpotAlert={liveBlindSpotTriggered}
              frozenNotice={messageBytesChanged && previewTextIdentical}
              compact
            />
          </div>
        </div>
      </div>

      {/* Collapsible Wire HEX Diff */}
      <details className="apple-glass-light rounded-[24px] overflow-hidden group">
        <summary className="px-6 py-4 flex items-center justify-between gap-3 cursor-pointer list-none hover:bg-black/[0.02]">
          <span className="inline-flex items-center gap-2.5 font-sans text-sm font-semibold text-[#0A0A0D]">
            <ArrowLeftRight className="w-4 h-4 text-[#52525B]" />
            {isTr
              ? `Byte Seviyesi Wire HEX Farkını İncele (${changedByteCount} değişti)`
              : `Inspect Byte-Level Wire HEX Diff (${changedByteCount} changed)`}
          </span>
          <span className="font-sans text-xs text-[#52525B] group-open:hidden">
            {isTr ? 'Göster' : 'Show'}
          </span>
          <span className="font-sans text-xs text-[#52525B] hidden group-open:inline">
            {isTr ? 'Gizle' : 'Hide'}
          </span>
        </summary>

        <div className="p-5 pt-3 grid grid-cols-1 lg:grid-cols-2 gap-4 border-t border-black/[0.06]">
          <div className="rounded-2xl bg-white border border-black/[0.07] p-4 font-mono text-xs text-[#52525B] break-all leading-relaxed max-h-36 overflow-y-auto">
            {baseHex || (isTr ? 'Baz wire byte’ları yükleniyor...' : 'Loading baseline wire bytes...')}
          </div>
          <div
            key={`hex-${pulseKey}`}
            className="rounded-2xl bg-white border border-black/[0.07] p-4 font-mono text-xs leading-relaxed max-h-36 overflow-y-auto"
          >
            <div className="flex flex-wrap gap-x-1 gap-y-0.5">
              {hexTokens.map((tok) => (
                <span
                  key={tok.index}
                  className={
                    tok.changed
                      ? 'bg-red-100 text-red-700 font-semibold rounded px-1 border-b border-red-400'
                      : 'text-[#71717A]'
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
