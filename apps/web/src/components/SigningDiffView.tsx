'use client';

import React, { useState } from 'react';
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

function StatusIcon({ status, className = 'w-3.5 h-3.5' }: { status: CheckStatus; className?: string }) {
  if (status === 'PASS') return <CheckCircle2 className={`${className} text-[#22C55E]`} />;
  if (status === 'FAIL') return <XCircle className={`${className} text-[#EF4444]`} />;
  return <AlertTriangle className={`${className} text-[#F59E0B]`} />;
}

function ComparisonRow({ item }: { item: FieldComparison }) {
  const palette = getStatusPalette(item.status);
  return (
    <div className="px-3.5 py-2.5 border-b border-[#1A2029] last:border-b-0 hover:bg-[#121720]/70 transition-colors">
      <div className="flex items-center justify-between gap-2 mb-1">
        <span className="font-mono text-[11px] font-medium text-[#D7DCE2] truncate">
          {item.label}
        </span>
        <span
          className={`inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider px-1.5 py-0.5 border shrink-0 ${palette.bg} ${palette.text} ${palette.border}`}
        >
          <StatusIcon status={item.status} className="w-3 h-3" />
          {item.status}
        </span>
      </div>
      <div className="grid grid-cols-1 gap-1 font-mono text-[11px]">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[#8792A1] text-[10px] uppercase shrink-0">EXP</span>
          <span className="text-[#9AA3AF] text-right break-all">{item.expected}</span>
        </div>
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[#8792A1] text-[10px] uppercase shrink-0">ACT</span>
          <span
            className={`text-right break-all font-medium ${
              item.status === 'PASS'
                ? 'text-[#22C55E]'
                : item.status === 'FAIL'
                  ? 'text-[#EF4444]'
                  : 'text-[#F59E0B]'
            }`}
          >
            {item.actual ?? 'MISSING / OMITTED'}
          </span>
        </div>
      </div>
      {item.reason && (
        <p className="mt-1.5 font-mono text-[10px] leading-relaxed text-[#9AA3AF] border-l-2 border-[#2E3744] pl-2">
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
      className={`border p-3.5 bg-[#0D1015] ${
        isBlindSpot ? 'border-[#EF4444]/60' : 'border-[#202630]'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`w-2 h-2 shrink-0 ${palette.dot}`} />
          <span className="font-mono text-xs font-semibold text-[#F3F4F0] truncate">
            {finding.targetField}
          </span>
          <span className="font-mono text-[11px] text-[#9AA3AF] truncate">
            {finding.mutationDescription}
          </span>
        </div>
        <span
          className={`font-mono text-[10px] uppercase tracking-wider px-2 py-0.5 border ${palette.bg} ${palette.text} ${palette.border}`}
        >
          {finding.status}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 font-mono text-[11px] mb-2">
        <div className="bg-[#090B0E] border border-[#1B222C] px-2.5 py-2">
          <div className="text-[9px] uppercase tracking-widest text-[#8792A1] mb-1">
            MESSAGE LAYER ({finding.messageChanged ? 'BYTES CHANGED' : 'UNCHANGED'})
          </div>
          <div className="text-[#9AA3AF] break-all">
            {finding.baselineMessageValue}{' '}
            <span className="text-[#8792A1]">→</span>{' '}
            <span className="text-[#F3F4F0]">{finding.mutatedMessageValue}</span>
          </div>
        </div>
        <div className="bg-[#090B0E] border border-[#1B222C] px-2.5 py-2">
          <div className="text-[9px] uppercase tracking-widest text-[#8792A1] mb-1">
            CLEAR SIGNING PREVIEW
          </div>
          <div className="text-[#9AA3AF] break-all">
            {finding.baselinePreviewValue ?? '—'}{' '}
            <span className="text-[#8792A1]">→</span>{' '}
            <span className={isBlindSpot ? 'text-[#EF4444] font-semibold' : 'text-[#22C55E]'}>
              {finding.mutatedPreviewValue ?? 'OMITTED / IDENTICAL'}
            </span>
          </div>
        </div>
      </div>

      <p className="font-mono text-[11px] text-[#9AA3AF] leading-relaxed">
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
      <div className="border border-[#202630] bg-[#0E1116] p-8 text-center font-mono text-xs text-[#9AA3AF]">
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
    <div className="space-y-5 animate-reveal">
      {/* 5 Live Preset Selector Strip */}
      <section aria-label="Preset Verification Scenarios">
        <div className="flex items-baseline justify-between gap-2 mb-3">
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight">Signing Inspector</h1>
          <span className="font-mono text-xs text-[#9AA3AF]">
            {presets.length} live presets
          </span>
        </div>

        <div className="grid grid-flow-col auto-cols-[12rem] sm:grid-flow-row sm:auto-cols-auto sm:grid-cols-2 xl:grid-cols-5 gap-2 overflow-x-auto max-w-full pb-1">
          {presets.map((entry) => {
            const isSelected = entry.id === activeEntry.id;
            const statusStyle = getStatusPalette(entry.report.overallStatus);
            const hasBlindSpot = entry.report.mutations.blindSpotCount > 0;
            return (
              <button
                key={entry.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelectPreset(entry.id)}
                className={`group text-left p-3 border transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                  isSelected
                    ? 'bg-[#131820] border-[#F3F4F0]/75'
                    : 'bg-[#0D1015] border-[#202630] hover:border-[#394454] hover:bg-[#11151C]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 w-full">
                  <span className="font-mono text-[10px] tracking-[0.14em] text-[#8792A1]">
                    {entry.report.flow === 'swap.exactIn' ? 'SWAP' : 'STAKE'}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 font-mono text-[9px] uppercase tracking-wider px-1.5 py-0.5 border ${statusStyle.bg} ${statusStyle.text} ${statusStyle.border}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${statusStyle.dot}`} />
                    {entry.report.overallStatus === 'FAIL' && hasBlindSpot ? 'BLIND SPOT' : entry.report.overallStatus}
                  </span>
                </div>
                <div>
                  <div className="font-display font-semibold text-sm text-[#F3F4F0] leading-snug">
                    {entry.descriptor.title || entry.label}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Diagnostic Verdict Banner */}
      <section className="reticle-box border border-[#222934] bg-[#0E1116] p-4 sm:p-5 stagger-1 animate-reveal">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-[0.12em] px-2.5 py-1 border ${overallPalette.bg} ${overallPalette.text} ${overallPalette.border}`}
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

            <p className="text-sm text-[#D7DCE2] leading-relaxed max-w-4xl">
              {report.messageLayer.errorMessage ?? diagnosis.detail}
            </p>
          </div>

          {/* Right: 3-Layer Status Strip + Actions */}
          <div className="flex flex-col items-stretch sm:items-end gap-2.5 shrink-0">
            <div className="grid grid-cols-3 gap-1.5">
              <div className={`px-2.5 py-1.5 border ${msgPalette.bg} ${msgPalette.border}`}>
                <div className="font-mono text-[9px] uppercase tracking-wider text-[#9AA3AF]">
                  MESSAGE
                </div>
                <div className={`font-mono text-[11px] font-semibold ${msgPalette.text}`}>
                  {report.messageLayer.status}
                </div>
              </div>
              <div className={`px-2.5 py-1.5 border ${prevPalette.bg} ${prevPalette.border}`}>
                <div className="font-mono text-[9px] uppercase tracking-wider text-[#9AA3AF]">
                  PREVIEW
                </div>
                <div className={`font-mono text-[11px] font-semibold ${prevPalette.text}`}>
                  {report.previewLayer.status}
                </div>
              </div>
              <div className={`px-2.5 py-1.5 border ${report.mutations.executed ? `${mutPalette.bg} ${mutPalette.border}` : 'border-[#202630]'}`}>
                <div className="font-mono text-[9px] uppercase tracking-wider text-[#9AA3AF]">
                  MUTATE
                </div>
                <div className={`font-mono text-[11px] font-semibold ${report.mutations.executed ? mutPalette.text : 'text-[#9AA3AF]'}`}>
                  {!report.mutations.executed ? 'NOT RUN' : report.mutations.blindSpotCount > 0
                    ? `${report.mutations.blindSpotCount} BLIND` : report.mutations.status}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenPrMarkdown(activeEntry)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#2E3744] bg-[#131820] hover:border-[#F3F4F0]/60 text-xs font-mono text-[#F3F4F0] transition-colors cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-[#9AA3AF]" />
                PR Markdown
              </button>
              <button
                type="button"
                onClick={() => onJumpToMutationLab(activeEntry)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#22C55E]/40 bg-[#22C55E]/10 hover:bg-[#22C55E]/15 text-xs font-mono text-[#22C55E] transition-colors cursor-pointer"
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
        className="grid grid-cols-1 lg:grid-cols-3 gap-4 stagger-2 animate-reveal"
      >
        {/* COLUMN 1: USER INTENT */}
        <div className="border border-[#202630] bg-[#0E1116] flex flex-col">
          <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-[#202630] bg-[#11151C]">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#9AA3AF]" />
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#8792A1]">
                  LAYER 01
                </div>
                <h2 className="font-display font-bold text-sm text-[#F3F4F0]">
                  User Intent & Expectations
                </h2>
              </div>
            </div>
            <span className="font-mono text-[10px] uppercase px-2 py-0.5 border border-[#2A3340] bg-[#090B0E] text-[#9AA3AF]">
              SOURCE OF TRUTH
            </span>
          </div>

          <div className="p-4 space-y-4 flex-1">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#8792A1] mb-2">
                DECLARED INTENT PARAMETERS
              </div>
              <div className="border border-[#1E2530] bg-[#090B0E] divide-y divide-[#1A2029]">
                {intentEntries.map(([key, value]) => (
                  <div
                    key={key}
                    className="flex items-baseline justify-between gap-3 px-3 py-2 font-mono text-xs"
                  >
                    <span className="text-[#8792A1] text-[11px] shrink-0">{key}</span>
                    <span
                      title={value}
                      className="text-[#F3F4F0] font-medium text-right break-all"
                    >
                      {value.length > 30 ? truncateAddress(value, 10, 8) : value}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Message Layer Field Comparisons */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#8792A1]">
                  INTENT → MESSAGE ASSERTIONS
                </span>
                <span className={`font-mono text-[10px] ${msgPalette.text}`}>
                  {report.messageLayer.comparisons.length} CHECKS
                </span>
              </div>
              <div className="border border-[#1E2530] bg-[#090B0E]">
                {report.messageLayer.comparisons.length > 0 ? (
                  report.messageLayer.comparisons.map((cmp, idx) => (
                    <ComparisonRow key={`${cmp.field}-${idx}`} item={cmp} />
                  ))
                ) : (
                  <div className="p-3 font-mono text-[11px] text-[#F59E0B]">
                    {report.messageLayer.errorMessage ??
                      'Message assertions skipped because message decoding failed safety guards.'}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* COLUMN 2: DECODED UNSIGNED SOLANA MESSAGE (WITH HEX | BASE64) */}
        <div className="border border-[#202630] bg-[#0E1116] flex flex-col">
          <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-[#202630] bg-[#11151C]">
            <div className="flex items-center gap-2">
              <Binary className="w-4 h-4 text-[#9AA3AF]" />
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#8792A1]">
                  LAYER 02
                </div>
                <h2 className="font-display font-bold text-sm text-[#F3F4F0]">
                  Decoded Solana Message
                </h2>
              </div>
            </div>
            <span
              className={`font-mono text-[10px] uppercase px-2 py-0.5 border ${msgPalette.bg} ${msgPalette.text} ${msgPalette.border}`}
            >
              {report.messageLayer.status}
            </span>
          </div>

          <div className="p-4 space-y-4 flex-1">
            {report.messageLayer.errorCode && (
              <div className="p-3 border border-[#F59E0B]/50 bg-[#F59E0B]/10 space-y-1">
                <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[#F59E0B]">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{report.messageLayer.errorCode}</span>
                </div>
                {report.messageLayer.errorMessage && (
                  <p className="font-mono text-[11px] text-[#E6E8E3] leading-relaxed break-words">
                    {report.messageLayer.errorMessage}
                  </p>
                )}
              </div>
            )}

            {decoded ? (
              <>
                {decoded.layoutWarning && (
                  <div className="p-2.5 border border-[#F59E0B]/50 bg-[#F59E0B]/10 font-mono text-[11px] text-[#F59E0B] flex items-center gap-2">
                    <AlertOctagon className="w-4 h-4 shrink-0" />
                    <span className="break-all">{decoded.layoutWarning}</span>
                  </div>
                )}

                {/* Program & Instruction Meta */}
                <div className="border border-[#1E2530] bg-[#090B0E] divide-y divide-[#1A2029] font-mono text-xs">
                  <div className="flex items-center justify-between gap-2 px-3 py-2">
                    <span className="text-[10px] uppercase text-[#8792A1]">VERSION</span>
                    <span className="text-[#F3F4F0] uppercase">{decoded.version}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 px-3 py-2">
                    <span className="text-[10px] uppercase text-[#8792A1]">INSTRUCTION</span>
                    <span className="text-[#22C55E] font-medium">{decoded.instructionName}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 px-3 py-2">
                    <span className="text-[10px] uppercase text-[#8792A1]">PROGRAM</span>
                    <span title={decoded.programAddress} className="text-[#D7DCE2] break-all text-right">
                      {truncateAddress(decoded.programAddress, 8, 6)}
                    </span>
                  </div>
                </div>

                {/* Decoded Arguments */}
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#8792A1] mb-1.5">
                    DECODED BINARY ARGUMENTS
                  </div>
                  <div className="border border-[#1E2530] bg-[#090B0E] divide-y divide-[#1A2029] font-mono text-xs">
                    {Object.entries(decoded.args).map(([k, v]) => (
                      <div key={k} className="flex items-center justify-between gap-2 px-3 py-2">
                        <span className="text-[#8792A1] text-[11px]">{k}</span>
                        <span className="text-[#F3F4F0] break-all text-right">{v}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Accounts & Roles */}
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#8792A1] mb-1.5">
                    ACCOUNT KEYS & ROLES ({decoded.accounts.length})
                  </div>
                  <div className="border border-[#1E2530] bg-[#090B0E] divide-y divide-[#1A2029]">
                    {decoded.accounts.map((acc, idx) => {
                      const isSigner = acc.role.toLowerCase().includes('signer');
                      const isExtra =
                        acc.name.toLowerCase().includes('extra') ||
                        acc.name.toLowerCase().includes('unknown') ||
                        acc.address.startsWith('SysvarC1ock');
                      return (
                        <div
                          key={`${acc.name}-${idx}`}
                          className={`px-3 py-2 font-mono text-[11px] ${
                            isExtra ? 'bg-[#F59E0B]/[0.07]' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[#D7DCE2] font-medium truncate">
                              [{idx}] {acc.name}
                            </span>
                            <span
                              className={`text-[9px] uppercase px-1.5 py-0.5 border shrink-0 ${
                                isSigner
                                  ? 'border-[#F59E0B]/40 bg-[#F59E0B]/10 text-[#F59E0B]'
                                  : 'border-[#252D39] bg-[#11151C] text-[#9AA3AF]'
                              }`}
                            >
                              {acc.role}
                            </span>
                          </div>
                          <div className="text-[10px] text-[#8792A1] mt-0.5 break-all">
                            {acc.address}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Wire Payload: HEX | BASE64 */}
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#8792A1] flex items-center gap-1.5">
                      <Code2 className="w-3.5 h-3.5" />
                      COMPILED WIRE BYTES
                    </span>
                    <div className="inline-flex border border-[#252D39] bg-[#090B0E]">
                      <button
                        type="button"
                        onClick={() => setRawEncoding('hex')}
                        className={`px-2 py-0.5 font-mono text-[10px] uppercase cursor-pointer ${
                          rawEncoding === 'hex'
                            ? 'bg-[#1D2430] text-[#F3F4F0]'
                            : 'text-[#8792A1] hover:text-[#9AA3AF]'
                        }`}
                      >
                        HEX
                      </button>
                      <button
                        type="button"
                        onClick={() => setRawEncoding('base64')}
                        className={`px-2 py-0.5 font-mono text-[10px] uppercase cursor-pointer ${
                          rawEncoding === 'base64'
                            ? 'bg-[#1D2430] text-[#F3F4F0]'
                            : 'text-[#8792A1] hover:text-[#9AA3AF]'
                        }`}
                      >
                        BASE64
                      </button>
                    </div>
                  </div>
                  <div className="border border-[#1E2530] bg-[#07090C] p-3 font-mono text-[11px] text-[#9AA3AF] break-all leading-relaxed max-h-36 overflow-y-auto">
                    {rawEncoding === 'hex'
                      ? (base64ToHex(decoded.rawMessageBase64) || decoded.rawMessageHexPreview)
                      : decoded.rawMessageBase64}
                  </div>
                </div>
              </>
            ) : (
              <div className="border border-[#1E2530] bg-[#090B0E] p-4 font-mono text-xs text-[#9AA3AF]">
                Compiled message could not be decoded into safe structured fields.
              </div>
            )}
          </div>
        </div>

        {/* COLUMN 3: CLEAR SIGNING PREVIEW + HARDWARE WALLET MOCK */}
        <div className="border border-[#202630] bg-[#0E1116] flex flex-col">
          <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-[#202630] bg-[#11151C]">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-[#9AA3AF]" />
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#8792A1]">
                  LAYER 03
                </div>
                <h2 className="font-display font-bold text-sm text-[#F3F4F0]">
                  Clear Signing Preview
                </h2>
              </div>
            </div>
            <span
              className={`font-mono text-[10px] uppercase px-2 py-0.5 border ${prevPalette.bg} ${prevPalette.text} ${prevPalette.border}`}
            >
              {report.previewLayer.status}
            </span>
          </div>

          <div className="p-4 space-y-4 flex-1">
            <WalletMockCard
              preview={report.previewLayer.preview}
              status={report.previewLayer.status}
              errorMessage={report.previewLayer.errorMessage}
              blindSpotAlert={report.mutations.blindSpotCount > 0}
            />

            {/* Preview Assertions */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#8792A1]">
                  MESSAGE → PREVIEW ASSERTIONS
                </span>
                <span className={`font-mono text-[10px] ${prevPalette.text}`}>
                  {report.previewLayer.comparisons.length} CHECKS
                </span>
              </div>
              <div className="border border-[#1E2530] bg-[#090B0E]">
                {report.previewLayer.comparisons.length > 0 ? (
                  report.previewLayer.comparisons.map((cmp, idx) => (
                    <ComparisonRow key={`${cmp.field}-${idx}`} item={cmp} />
                  ))
                ) : (
                  <div className="p-3 font-mono text-[11px] text-[#F59E0B]">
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
        <section className="border border-[#202630] bg-[#0E1116] p-4 sm:p-5 stagger-3 animate-reveal">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
            <div className="flex items-center gap-2">
              <FileCode2 className="w-4 h-4 text-[#9AA3AF]" />
              <h3 className="font-display font-bold text-sm text-[#F3F4F0]">
                Automated `--mutate` Blind-Spot Sweep
              </h3>
            </div>
            <span
              className={`font-mono text-[10px] uppercase tracking-wider px-2 py-0.5 border ${mutPalette.bg} ${mutPalette.text} ${mutPalette.border}`}
            >
              {report.mutations.blindSpotCount > 0
                ? `${report.mutations.blindSpotCount} BLIND SPOT(S) DETECTED`
                : `ALL ${report.mutations.findings.length} MUTATIONS VISIBLE`}
            </span>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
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
