'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertOctagon,
  AlertTriangle,
  Binary,
  CheckCircle2,
  ChevronRight,
  Code2,
  Eye,
  FileCode2,
  FileText,
  FlaskConical,
  Layers,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type {
  CheckStatus,
  FieldComparison,
  MutationFinding,
  PresetRunEntry,
} from '@/lib/types';
import {
  base64ToHex,
  getLayerDiagnosis,
  getStatusPalette,
  truncateAddress,
} from '@/lib/format';
import { WalletMockCard } from './WalletMockCard';

interface SigningDiffViewProps {
  presets: PresetRunEntry[];
  selectedPresetId: string;
  onSelectPreset: (id: string) => void;
  onOpenPrMarkdown: (entry: PresetRunEntry) => void;
  onJumpToMutationLab: (entry: PresetRunEntry) => void;
}

function StatusIcon({
  status,
  className = 'w-3.5 h-3.5',
}: {
  status: CheckStatus;
  className?: string;
}) {
  if (status === 'PASS') return <CheckCircle2 className={`${className} text-emerald-400`} />;
  if (status === 'FAIL') return <XCircle className={`${className} text-red-400`} />;
  return <AlertTriangle className={`${className} text-amber-400`} />;
}

function ComparisonRow({ item }: { item: FieldComparison }) {
  const palette = getStatusPalette(item.status);
  return (
    <div className="px-4 py-3 border-b border-white/[0.06] last:border-b-0 hover:bg-white/[0.025] transition-colors">
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <span className="font-mono text-[11px] font-medium text-white truncate">
          {item.label}
        </span>
        <span
          className={`inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full border shrink-0 ${palette.bg} ${palette.text} ${palette.border}`}
        >
          <StatusIcon status={item.status} className="w-3 h-3" />
          {item.status}
        </span>
      </div>
      <div className="grid grid-cols-1 gap-1 font-mono text-[11px]">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[#64748B] text-[10px] uppercase shrink-0">EXP</span>
          <span className="text-[#94A3B8] text-right break-all">{item.expected}</span>
        </div>
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[#64748B] text-[10px] uppercase shrink-0">ACT</span>
          <span
            className={`text-right break-all font-medium ${
              item.status === 'PASS'
                ? 'text-emerald-300'
                : item.status === 'FAIL'
                  ? 'text-red-300'
                  : 'text-amber-300'
            }`}
          >
            {item.actual ?? 'MISSING / OMITTED'}
          </span>
        </div>
      </div>
      {item.reason && (
        <p className="mt-2 font-mono text-[10px] leading-relaxed text-[#94A3B8] border-l-2 border-white/15 pl-2.5">
          {item.reason}
        </p>
      )}
    </div>
  );
}

function MutationFindingCard({ finding }: { finding: MutationFinding }) {
  const palette = getStatusPalette(finding.status);
  const isBlindSpot = finding.status === 'BLIND_SPOT';
  return (
    <div
      className={`rounded-2xl p-4 border transition-colors ${
        isBlindSpot
          ? 'border-red-400/50 bg-red-500/[0.07]'
          : 'border-white/[0.08] bg-black/35'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`w-2 h-2 rounded-full shrink-0 ${palette.dot}`} />
          <span className="font-mono text-xs font-semibold text-white truncate">
            {finding.targetField}
          </span>
          <span className="font-mono text-[11px] text-[#94A3B8] truncate">
            {finding.mutationDescription}
          </span>
        </div>
        <span
          className={`font-mono text-[10px] uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${palette.bg} ${palette.text} ${palette.border}`}
        >
          {finding.status}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 font-mono text-[11px] mb-2.5">
        <div className="rounded-xl liquid-well px-3 py-2.5">
          <div className="text-[9px] uppercase tracking-widest text-[#64748B] mb-1">
            MESSAGE LAYER ({finding.messageChanged ? 'BYTES CHANGED' : 'UNCHANGED'})
          </div>
          <div className="text-[#94A3B8] break-all">
            {finding.baselineMessageValue}{' '}
            <span className="text-[#64748B]">→</span>{' '}
            <span className="text-white">{finding.mutatedMessageValue}</span>
          </div>
        </div>
        <div className="rounded-xl liquid-well px-3 py-2.5">
          <div className="text-[9px] uppercase tracking-widest text-[#64748B] mb-1">
            CLEAR SIGNING PREVIEW
          </div>
          <div className="text-[#94A3B8] break-all">
            {finding.baselinePreviewValue ?? '—'}{' '}
            <span className="text-[#64748B]">→</span>{' '}
            <span className={isBlindSpot ? 'text-red-300 font-semibold' : 'text-emerald-300'}>
              {finding.mutatedPreviewValue ?? 'OMITTED / IDENTICAL'}
            </span>
          </div>
        </div>
      </div>

      <p className="font-mono text-[11px] text-[#94A3B8] leading-relaxed">
        {finding.explanation}
      </p>
    </div>
  );
}

export function SigningDiffView({
  presets,
  selectedPresetId,
  onSelectPreset,
  onOpenPrMarkdown,
  onJumpToMutationLab,
}: SigningDiffViewProps) {
  const [rawEncoding, setRawEncoding] = useState<'hex' | 'base64'>('hex');

  const activeEntry =
    presets.find((p) => p.id === selectedPresetId) ?? presets[0] ?? null;

  if (!activeEntry) {
    return (
      <div className="liquid-glass-studio rounded-3xl p-10 text-center font-mono text-xs text-[#94A3B8]">
        No live presets loaded from @intentdiff/core.
      </div>
    );
  }

  const { report } = activeEntry;
  const overallPalette = getStatusPalette(report.overallStatus);
  const msgPalette = getStatusPalette(report.messageLayer.status);
  const prevPalette = getStatusPalette(report.previewLayer.status);
  const mutPalette = getStatusPalette(report.mutations.status);
  const diagnosis = getLayerDiagnosis(
    report.messageLayer.status,
    report.previewLayer.status,
    report.mutations.blindSpotCount,
  );
  const diagnosisPalette = getStatusPalette(diagnosis.tone);

  const decoded = report.messageLayer.decoded;
  const intentEntries = Object.entries(report.intent);

  return (
    <div className="space-y-6">
      {/* 5 Live Preset Selector Strip */}
      <section aria-label="Preset Verification Scenarios" className="space-y-3.5">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <h1 className="font-display text-2xl sm:text-[28px] font-bold tracking-[-0.025em] text-white">
              Signing Inspector
            </h1>
            <p className="text-xs sm:text-sm text-[#94A3B8] mt-0.5">
              Compare User Intent, unsigned Solana wire bytes, and live Codama sRFC 39 hardware previews.
            </p>
          </div>
          <span className="font-mono text-[11px] px-3 py-1 rounded-full liquid-glass-pill text-[#94A3B8] shrink-0">
            {presets.length} live presets
          </span>
        </div>

        <div className="grid grid-flow-col auto-cols-[13rem] sm:grid-flow-row sm:auto-cols-auto sm:grid-cols-2 xl:grid-cols-5 gap-3 overflow-x-auto max-w-full pb-1">
          {presets.map((entry) => {
            const isSelected = entry.id === activeEntry.id;
            const statusStyle = getStatusPalette(entry.report.overallStatus);
            const hasBlindSpot = entry.report.mutations.blindSpotCount > 0;
            return (
              <motion.button
                key={entry.id}
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.985 }}
                aria-pressed={isSelected}
                onClick={() => onSelectPreset(entry.id)}
                className={`group text-left p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                  isSelected
                    ? 'liquid-glass border-white/30 shadow-[0_12px_32px_-12px_rgba(16,185,129,0.28)]'
                    : 'liquid-glass-studio border-white/[0.08] hover:border-white/20'
                }`}
              >
                <div className="flex items-center justify-between gap-2 w-full">
                  <span className="font-mono text-[10px] tracking-[0.14em] text-[#64748B]">
                    {entry.report.flow === 'swap.exactIn' ? 'SWAP' : 'STAKE'}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-wider px-2 py-0.5 rounded-full border ${statusStyle.bg} ${statusStyle.text} ${statusStyle.border}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${statusStyle.dot}`} />
                    {entry.report.overallStatus === 'FAIL' && hasBlindSpot
                      ? 'BLIND SPOT'
                      : entry.report.overallStatus}
                  </span>
                </div>
                <div className="font-display font-semibold text-[15px] text-white leading-snug">
                  {entry.descriptor.title || entry.label}
                </div>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* Diagnostic Verdict Banner */}
      <section className="liquid-glass rounded-[26px] p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className={`inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-[0.1em] px-3 py-1 rounded-full border ${overallPalette.bg} ${overallPalette.text} ${overallPalette.border}`}
              >
                {report.overallStatus === 'PASS' ? (
                  <ShieldCheck className="w-3.5 h-3.5" />
                ) : report.overallStatus === 'FAIL' ? (
                  <ShieldAlert className="w-3.5 h-3.5" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5" />
                )}
                {report.overallStatus} · EXIT {report.exitCode}
              </span>
              <span
                className={`font-mono text-[11px] uppercase tracking-wider font-semibold ${diagnosisPalette.text}`}
              >
                {diagnosis.headline}
              </span>
            </div>

            <p className="text-sm text-[#CBD5E1] leading-relaxed max-w-4xl">
              {report.messageLayer.errorMessage ?? diagnosis.detail}
            </p>
          </div>

          {/* Right: 3-Layer Status Strip + Glass Action Pills */}
          <div className="flex flex-col items-stretch sm:items-end gap-3 shrink-0">
            <div className="grid grid-cols-3 gap-2">
              <div className={`rounded-xl px-3 py-2 border ${msgPalette.bg} ${msgPalette.border}`}>
                <div className="font-mono text-[9px] uppercase tracking-wider text-[#94A3B8]">
                  MESSAGE
                </div>
                <div className={`font-mono text-[11px] font-semibold mt-0.5 ${msgPalette.text}`}>
                  {report.messageLayer.status}
                </div>
              </div>
              <div className={`rounded-xl px-3 py-2 border ${prevPalette.bg} ${prevPalette.border}`}>
                <div className="font-mono text-[9px] uppercase tracking-wider text-[#94A3B8]">
                  PREVIEW
                </div>
                <div className={`font-mono text-[11px] font-semibold mt-0.5 ${prevPalette.text}`}>
                  {report.previewLayer.status}
                </div>
              </div>
              <div
                className={`rounded-xl px-3 py-2 border ${
                  report.mutations.executed
                    ? `${mutPalette.bg} ${mutPalette.border}`
                    : 'border-white/10 bg-white/[0.03]'
                }`}
              >
                <div className="font-mono text-[9px] uppercase tracking-wider text-[#94A3B8]">
                  MUTATE
                </div>
                <div
                  className={`font-mono text-[11px] font-semibold mt-0.5 ${
                    report.mutations.executed ? mutPalette.text : 'text-[#94A3B8]'
                  }`}
                >
                  {!report.mutations.executed
                    ? 'NOT RUN'
                    : report.mutations.blindSpotCount > 0
                      ? `${report.mutations.blindSpotCount} BLIND`
                      : report.mutations.status}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenPrMarkdown(activeEntry)}
                className="liquid-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-sans font-medium cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-[#94A3B8]" />
                PR Markdown
              </button>
              <button
                type="button"
                onClick={() => onJumpToMutationLab(activeEntry)}
                className="liquid-btn-primary inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-sans font-semibold cursor-pointer"
              >
                <FlaskConical className="w-3.5 h-3.5" />
                Open in Lab
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 3-Column Synchronized Diff Matrix */}
      <section
        aria-label="Three Layer Synchronized Diff"
        className="grid grid-cols-1 lg:grid-cols-3 gap-5"
      >
        {/* COLUMN 1: USER INTENT */}
        <div className="liquid-glass-studio rounded-[26px] flex flex-col overflow-hidden">
          <div className="flex items-center justify-between gap-2 px-5 py-4 border-b border-white/[0.08] bg-white/[0.02]">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl liquid-glass-pill flex items-center justify-center text-sky-300">
                <Layers className="w-4 h-4" />
              </div>
              <div>
                <div className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#64748B]">
                  LAYER 01
                </div>
                <h2 className="font-display font-semibold text-base text-white">
                  User Intent
                </h2>
              </div>
            </div>
            <span className="font-mono text-[9px] uppercase px-2.5 py-1 rounded-full border border-white/12 bg-white/[0.04] text-[#94A3B8]">
              SOURCE OF TRUTH
            </span>
          </div>

          <div className="p-5 space-y-5 flex-1">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#64748B] mb-2">
                DECLARED INTENT PARAMETERS
              </div>
              <div className="rounded-2xl liquid-well divide-y divide-white/[0.06] overflow-hidden">
                {intentEntries.map(([key, value]) => (
                  <div
                    key={key}
                    className="flex items-baseline justify-between gap-3 px-4 py-2.5 font-mono text-xs"
                  >
                    <span className="text-[#64748B] text-[11px] shrink-0">{key}</span>
                    <span
                      title={value}
                      className="text-white font-medium text-right break-all"
                    >
                      {value.length > 30 ? truncateAddress(value, 10, 8) : value}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#64748B]">
                  INTENT → MESSAGE ASSERTIONS
                </span>
                <span className={`font-mono text-[10px] ${msgPalette.text}`}>
                  {report.messageLayer.comparisons.length} CHECKS
                </span>
              </div>
              <div className="rounded-2xl liquid-well overflow-hidden">
                {report.messageLayer.comparisons.length > 0 ? (
                  report.messageLayer.comparisons.map((cmp, idx) => (
                    <ComparisonRow key={`${cmp.field}-${idx}`} item={cmp} />
                  ))
                ) : (
                  <div className="p-4 font-mono text-[11px] text-amber-300">
                    {report.messageLayer.errorMessage ??
                      'Message assertions skipped because message decoding failed safety guards.'}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* COLUMN 2: DECODED UNSIGNED SOLANA MESSAGE */}
        <div className="liquid-glass-studio rounded-[26px] flex flex-col overflow-hidden">
          <div className="flex items-center justify-between gap-2 px-5 py-4 border-b border-white/[0.08] bg-white/[0.02]">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl liquid-glass-pill flex items-center justify-center text-emerald-300">
                <Binary className="w-4 h-4" />
              </div>
              <div>
                <div className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#64748B]">
                  LAYER 02
                </div>
                <h2 className="font-display font-semibold text-base text-white">
                  Solana Message
                </h2>
              </div>
            </div>
            <span
              className={`font-mono text-[10px] uppercase px-2.5 py-0.5 rounded-full border ${msgPalette.bg} ${msgPalette.text} ${msgPalette.border}`}
            >
              {report.messageLayer.status}
            </span>
          </div>

          <div className="p-5 space-y-5 flex-1">
            {report.messageLayer.errorCode && (
              <div className="rounded-2xl p-3.5 border border-amber-400/45 bg-amber-500/10 space-y-1">
                <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold text-amber-300">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{report.messageLayer.errorCode}</span>
                </div>
                {report.messageLayer.errorMessage && (
                  <p className="font-mono text-[11px] text-[#E2E8F0] leading-relaxed break-words">
                    {report.messageLayer.errorMessage}
                  </p>
                )}
              </div>
            )}

            {decoded ? (
              <>
                {decoded.layoutWarning && (
                  <div className="rounded-2xl p-3 border border-amber-400/45 bg-amber-500/10 font-mono text-[11px] text-amber-300 flex items-center gap-2">
                    <AlertOctagon className="w-4 h-4 shrink-0" />
                    <span className="break-all">{decoded.layoutWarning}</span>
                  </div>
                )}

                <div className="rounded-2xl liquid-well divide-y divide-white/[0.06] font-mono text-xs overflow-hidden">
                  <div className="flex items-center justify-between gap-2 px-4 py-2.5">
                    <span className="text-[10px] uppercase text-[#64748B]">VERSION</span>
                    <span className="text-white uppercase">{decoded.version}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 px-4 py-2.5">
                    <span className="text-[10px] uppercase text-[#64748B]">INSTRUCTION</span>
                    <span className="text-emerald-300 font-medium">{decoded.instructionName}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 px-4 py-2.5">
                    <span className="text-[10px] uppercase text-[#64748B]">PROGRAM</span>
                    <span title={decoded.programAddress} className="text-[#CBD5E1] break-all text-right">
                      {truncateAddress(decoded.programAddress, 8, 6)}
                    </span>
                  </div>
                </div>

                <div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#64748B] mb-2">
                    DECODED BINARY ARGUMENTS
                  </div>
                  <div className="rounded-2xl liquid-well divide-y divide-white/[0.06] font-mono text-xs overflow-hidden">
                    {Object.entries(decoded.args).map(([k, v]) => (
                      <div key={k} className="flex items-center justify-between gap-2 px-4 py-2.5">
                        <span className="text-[#64748B] text-[11px]">{k}</span>
                        <span className="text-white break-all text-right">{v}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#64748B] mb-2">
                    ACCOUNT KEYS &amp; ROLES ({decoded.accounts.length})
                  </div>
                  <div className="rounded-2xl liquid-well divide-y divide-white/[0.06] overflow-hidden">
                    {decoded.accounts.map((acc, idx) => {
                      const isSigner = acc.role.toLowerCase().includes('signer');
                      const isExtra =
                        acc.name.toLowerCase().includes('extra') ||
                        acc.name.toLowerCase().includes('unknown') ||
                        acc.address.startsWith('SysvarC1ock');
                      return (
                        <div
                          key={`${acc.name}-${idx}`}
                          className={`px-4 py-2.5 font-mono text-[11px] ${
                            isExtra ? 'bg-amber-500/[0.08]' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-white font-medium truncate">
                              [{idx}] {acc.name}
                            </span>
                            <span
                              className={`text-[9px] uppercase px-2 py-0.5 rounded-full border shrink-0 ${
                                isSigner
                                  ? 'border-amber-400/40 bg-amber-500/12 text-amber-300'
                                  : 'border-white/10 bg-white/[0.04] text-[#94A3B8]'
                              }`}
                            >
                              {acc.role}
                            </span>
                          </div>
                          <div className="text-[10px] text-[#64748B] mt-0.5 break-all">
                            {acc.address}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#64748B] flex items-center gap-1.5">
                      <Code2 className="w-3.5 h-3.5" />
                      COMPILED WIRE BYTES
                    </span>
                    <div className="inline-flex p-0.5 rounded-full bg-black/50 border border-white/10">
                      {(['hex', 'base64'] as const).map((enc) => (
                        <button
                          key={enc}
                          type="button"
                          onClick={() => setRawEncoding(enc)}
                          className={`px-2.5 py-0.5 rounded-full font-mono text-[10px] uppercase cursor-pointer transition-colors ${
                            rawEncoding === enc
                              ? 'bg-white/15 text-white'
                              : 'text-[#64748B] hover:text-white'
                          }`}
                        >
                          {enc}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="rounded-2xl liquid-well p-3.5 font-mono text-[11px] text-[#94A3B8] break-all leading-relaxed max-h-36 overflow-y-auto">
                    {rawEncoding === 'hex'
                      ? base64ToHex(decoded.rawMessageBase64) || decoded.rawMessageHexPreview
                      : decoded.rawMessageBase64}
                  </div>
                </div>
              </>
            ) : (
              <div className="rounded-2xl liquid-well p-4 font-mono text-xs text-[#94A3B8]">
                Compiled message could not be decoded into safe structured fields.
              </div>
            )}
          </div>
        </div>

        {/* COLUMN 3: CLEAR SIGNING PREVIEW */}
        <div className="liquid-glass-studio rounded-[26px] flex flex-col overflow-hidden">
          <div className="flex items-center justify-between gap-2 px-5 py-4 border-b border-white/[0.08] bg-white/[0.02]">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl liquid-glass-pill flex items-center justify-center text-emerald-300">
                <Eye className="w-4 h-4" />
              </div>
              <div>
                <div className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#64748B]">
                  LAYER 03
                </div>
                <h2 className="font-display font-semibold text-base text-white">
                  Clear Signing Preview
                </h2>
              </div>
            </div>
            <span
              className={`font-mono text-[10px] uppercase px-2.5 py-0.5 rounded-full border ${prevPalette.bg} ${prevPalette.text} ${prevPalette.border}`}
            >
              {report.previewLayer.status}
            </span>
          </div>

          <div className="p-5 space-y-5 flex-1">
            <WalletMockCard
              preview={report.previewLayer.preview}
              status={report.previewLayer.status}
              errorMessage={report.previewLayer.errorMessage}
              blindSpotAlert={report.mutations.blindSpotCount > 0}
            />

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#64748B]">
                  MESSAGE → PREVIEW ASSERTIONS
                </span>
                <span className={`font-mono text-[10px] ${prevPalette.text}`}>
                  {report.previewLayer.comparisons.length} CHECKS
                </span>
              </div>
              <div className="rounded-2xl liquid-well overflow-hidden">
                {report.previewLayer.comparisons.length > 0 ? (
                  report.previewLayer.comparisons.map((cmp, idx) => (
                    <ComparisonRow key={`${cmp.field}-${idx}`} item={cmp} />
                  ))
                ) : (
                  <div className="p-4 font-mono text-[11px] text-amber-300">
                    {report.previewLayer.errorMessage ??
                      'Preview assertions unavailable for this transaction.'}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Automated Blind-Spot Mutation Findings Matrix */}
      {report.mutations.executed && report.mutations.findings.length > 0 && (
        <section className="liquid-glass-studio rounded-[26px] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl liquid-glass-pill flex items-center justify-center text-sky-300">
                <FileCode2 className="w-4 h-4" />
              </div>
              <h3 className="font-display font-semibold text-base text-white">
                Automated <code className="font-mono text-emerald-300">--mutate</code> Blind-Spot Sweep
              </h3>
            </div>
            <span
              className={`font-mono text-[10px] uppercase tracking-wider px-3 py-1 rounded-full border ${mutPalette.bg} ${mutPalette.text} ${mutPalette.border}`}
            >
              {report.mutations.blindSpotCount > 0
                ? `${report.mutations.blindSpotCount} BLIND SPOT(S) DETECTED`
                : `ALL ${report.mutations.findings.length} MUTATIONS VISIBLE`}
            </span>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            {report.mutations.findings.map((finding, idx) => (
              <MutationFindingCard
                key={`${finding.targetField}-${idx}`}
                finding={finding}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
