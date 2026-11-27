'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertOctagon,
  AlertTriangle,
  Binary,
  CheckCircle2,
  ChevronRight,
  Code2,
  FileText,
  FlaskConical,
  ListChecks,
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
import { BorderBeam, TiltGlassCard } from './LiquidMotion';
import { WalletMockCard } from './WalletMockCard';

interface SigningDiffViewProps {
  presets: PresetRunEntry[];
  selectedPresetId: string;
  onSelectPreset: (id: string) => void;
  onOpenPrMarkdown: (entry: PresetRunEntry) => void;
  onJumpToMutationLab: (entry: PresetRunEntry) => void;
}

type DetailTab = 'mutations' | 'assertions' | 'wire';

function StatusIcon({
  status,
  className = 'w-4 h-4',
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
    <div className="px-4 py-3.5 border-b border-white/[0.06] last:border-b-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:bg-white/[0.02] transition-colors">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <StatusIcon status={item.status} className="w-4 h-4 shrink-0" />
          <span className="font-sans text-sm font-medium text-white truncate">
            {item.label}
          </span>
        </div>
        {item.reason && (
          <p className="mt-1 font-sans text-xs text-[#A1A1A6] pl-6 leading-relaxed">
            {item.reason}
          </p>
        )}
      </div>

      <div className="flex items-center gap-2.5 font-mono text-xs pl-6 sm:pl-0 shrink-0">
        <span className="text-[#A1A1A6] truncate max-w-[160px]" title={item.expected}>
          {item.expected.length > 22 ? truncateAddress(item.expected, 7, 5) : item.expected}
        </span>
        <span className="text-[#475569]">→</span>
        <span
          title={item.actual ?? 'OMITTED'}
          className={`font-medium truncate max-w-[180px] ${
            item.status === 'PASS'
              ? 'text-emerald-300'
              : item.status === 'FAIL'
                ? 'text-red-300'
                : 'text-amber-300'
          }`}
        >
          {item.actual
            ? item.actual.length > 22
              ? truncateAddress(item.actual, 7, 5)
              : item.actual
            : 'OMITTED'}
        </span>
        <span
          className={`hidden md:inline-block font-mono text-[11px] uppercase px-2.5 py-0.5 rounded-full border ${palette.bg} ${palette.text} ${palette.border}`}
        >
          {item.status}
        </span>
      </div>
    </div>
  );
}

function MutationFindingCard({ finding }: { finding: MutationFinding }) {
  const palette = getStatusPalette(finding.status);
  const isBlindSpot = finding.status === 'BLIND_SPOT';
  return (
    <div
      className={`rounded-2xl p-4.5 border transition-colors ${
        isBlindSpot
          ? 'border-red-400/50 bg-red-500/[0.08]'
          : 'border-white/[0.08] bg-black/35'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${palette.dot}`} />
          <span className="font-mono text-sm font-semibold text-white">
            {finding.targetField}
          </span>
          <span className="font-sans text-xs text-[#A1A1A6] truncate">
            · {finding.mutationDescription}
          </span>
        </div>
        <span
          className={`font-mono text-[11px] uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${palette.bg} ${palette.text} ${palette.border}`}
        >
          {finding.status}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 font-mono text-xs mb-3">
        <div className="rounded-xl liquid-well px-3.5 py-2.5">
          <span className="text-[11px] uppercase text-[#A1A1A6] block mb-0.5">
            Tx Bytes
          </span>
          <span className="text-[#D1D1D6] break-all">
            {finding.baselineMessageValue} →{' '}
            <strong className="text-white">{finding.mutatedMessageValue}</strong>
          </span>
        </div>
        <div className="rounded-xl liquid-well px-3.5 py-2.5">
          <span className="text-[11px] uppercase text-[#A1A1A6] block mb-0.5">
            Hardware Preview
          </span>
          <span
            className={
              isBlindSpot
                ? 'text-red-300 font-semibold break-all'
                : 'text-emerald-300 break-all'
            }
          >
            {finding.mutatedPreviewValue ?? 'FROZEN / OMITTED'}
          </span>
        </div>
      </div>

      <p className="font-sans text-xs text-[#D1D1D6] leading-relaxed">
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
  const [detailTab, setDetailTab] = useState<DetailTab>('mutations');
  const [rawEncoding, setRawEncoding] = useState<'hex' | 'base64'>('hex');

  const activeEntry =
    presets.find((p) => p.id === selectedPresetId) ?? presets[0] ?? null;

  if (!activeEntry) {
    return (
      <div className="liquid-glass-studio rounded-3xl p-10 text-center font-sans text-sm text-[#A1A1A6]">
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
  const decoded = report.messageLayer.decoded;
  const intentEntries = Object.entries(report.intent);

  const hasMutations = report.mutations.executed && report.mutations.findings.length > 0;
  const activeDetailTab: DetailTab =
    detailTab === 'mutations' && !hasMutations ? 'assertions' : detailTab;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Compact Preset Pill Selector */}
      <section aria-label="Preset Verification Scenarios" className="space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-[-0.025em] text-white">
              Signing Inspector
            </h1>
            <p className="text-sm text-[#A1A1A6] mt-1">
              Select a scenario to compare User Intent against the live Codama hardware preview.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
          {presets.map((entry) => {
            const isSelected = entry.id === activeEntry.id;
            const statusStyle = getStatusPalette(entry.report.overallStatus);
            return (
              <button
                key={entry.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelectPreset(entry.id)}
                className={`relative shrink-0 inline-flex items-center gap-2.5 px-4 py-2.5 rounded-full border font-sans text-[13px] font-medium transition-all cursor-pointer ${
                  isSelected
                    ? 'liquid-glass border-white/30 text-white shadow-[0_8px_24px_-10px_rgba(16,185,129,0.35)]'
                    : 'bg-white/[0.03] border-white/[0.09] text-[#D1D1D6] hover:text-white hover:border-white/22'
                }`}
              >
                <span className={`w-2 h-2 rounded-full shrink-0 ${statusStyle.dot}`} />
                <span>{entry.descriptor.title || entry.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Focused 2-Column Stage: Left Verdict & Summary, Right 3D Hardware Mock */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-5">
          <div className="liquid-glass rounded-[28px] p-6 sm:p-7 space-y-5 relative overflow-hidden">
            <BorderBeam
              tone={report.overallStatus === 'FAIL' ? 'danger' : 'titanium'}
              duration={report.overallStatus === 'FAIL' ? 7 : 12}
            />
            {/* Status Header */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span
                className={`inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.08em] px-3.5 py-1.5 rounded-full border ${overallPalette.bg} ${overallPalette.text} ${overallPalette.border}`}
              >
                {report.overallStatus === 'PASS' ? (
                  <ShieldCheck className="w-4 h-4" />
                ) : report.overallStatus === 'FAIL' ? (
                  <ShieldAlert className="w-4 h-4" />
                ) : (
                  <AlertTriangle className="w-4 h-4" />
                )}
                {report.overallStatus} · EXIT {report.exitCode}
              </span>

              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                <span className={`px-2.5 py-1 rounded-full border ${msgPalette.bg} ${msgPalette.text} ${msgPalette.border}`}>
                  MSG: {report.messageLayer.status}
                </span>
                <span className={`px-2.5 py-1 rounded-full border ${prevPalette.bg} ${prevPalette.text} ${prevPalette.border}`}>
                  SCREEN: {report.previewLayer.status}
                </span>
                {report.mutations.executed && (
                  <span className={`px-2.5 py-1 rounded-full border ${mutPalette.bg} ${mutPalette.text} ${mutPalette.border}`}>
                    {report.mutations.blindSpotCount > 0
                      ? `${report.mutations.blindSpotCount} BLIND`
                      : 'MUTATE OK'}
                  </span>
                )}
              </div>
            </div>

            {/* Plain-English Diagnosis */}
            <div className="space-y-2">
              <h2 className="font-display font-bold text-2xl text-white tracking-[-0.02em]">
                {diagnosis.headline}
              </h2>
              <p className="text-[15px] text-[#D1D1D6] leading-relaxed">
                {report.messageLayer.errorMessage ?? diagnosis.detail}
              </p>
            </div>

            {report.messageLayer.errorCode && (
              <div className="rounded-2xl p-4 border border-amber-400/40 bg-amber-500/[0.08] flex items-start gap-3 font-sans text-xs text-amber-100">
                <AlertOctagon className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="block font-mono text-[11px] uppercase tracking-wider text-amber-300 mb-0.5">
                    {report.messageLayer.errorCode}
                  </strong>
                  <span>{report.messageLayer.errorMessage}</span>
                </div>
              </div>
            )}

            {/* Clean Intent Parameters Card */}
            <div>
              <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#A1A1A6] mb-2.5">
                User Intent Parameters
              </div>
              <div className="rounded-2xl liquid-well divide-y divide-white/[0.06] overflow-hidden">
                {intentEntries.map(([key, value]) => (
                  <div
                    key={key}
                    className="flex items-baseline justify-between gap-4 px-4 py-3 text-sm"
                  >
                    <span className="font-sans text-xs font-medium text-[#A1A1A6] shrink-0">
                      {key}
                    </span>
                    <span title={value} className="font-mono text-[13px] text-white font-medium text-right break-all">
                      {value.length > 32 ? truncateAddress(value, 10, 8) : value}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Primary Action Pills */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onJumpToMutationLab(activeEntry)}
                className="liquid-btn-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-sans font-semibold cursor-pointer"
              >
                <FlaskConical className="w-4 h-4" />
                Test in Mutation Lab
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onOpenPrMarkdown(activeEntry)}
                className="liquid-btn-secondary inline-flex items-center gap-2 px-4.5 py-2.5 rounded-full text-sm font-sans font-medium cursor-pointer"
              >
                <FileText className="w-4 h-4 text-[#A1A1A6]" />
                View PR Markdown
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT: Focal 3D Tilt Hardware Wallet Preview */}
        <div className="lg:col-span-5 group/tilt">
          <TiltGlassCard
            intensity={5}
            glareColor={
              report.mutations.blindSpotCount > 0 || report.overallStatus === 'FAIL'
                ? 'rgba(239, 68, 68, 0.14)'
                : 'rgba(52, 211, 153, 0.14)'
            }
          >
            <WalletMockCard
              preview={report.previewLayer.preview}
              status={report.previewLayer.status}
              errorMessage={report.previewLayer.errorMessage}
              blindSpotAlert={report.mutations.blindSpotCount > 0}
            />
          </TiltGlassCard>
        </div>
      </section>

      {/* Progressive Disclosure: Tabbed Technical Deep-Dive */}
      <section className="liquid-glass-studio rounded-[28px] overflow-hidden">
        <div className="px-5 py-4 border-b border-white/[0.08] bg-white/[0.02] flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex p-1 rounded-full bg-black/45 border border-white/10">
            {hasMutations && (
              <button
                type="button"
                onClick={() => setDetailTab('mutations')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-full font-sans text-xs font-medium cursor-pointer transition-colors ${
                  activeDetailTab === 'mutations'
                    ? 'bg-white/15 text-white'
                    : 'text-[#A1A1A6] hover:text-white'
                }`}
              >
                <FlaskConical className="w-3.5 h-3.5" />
                Mutation Sweep ({report.mutations.findings.length})
              </button>
            )}
            <button
              type="button"
              onClick={() => setDetailTab('assertions')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full font-sans text-xs font-medium cursor-pointer transition-colors ${
                activeDetailTab === 'assertions'
                  ? 'bg-white/15 text-white'
                  : 'text-[#A1A1A6] hover:text-white'
              }`}
            >
              <ListChecks className="w-3.5 h-3.5" />
              Field Assertions (
              {report.messageLayer.comparisons.length + report.previewLayer.comparisons.length})
            </button>
            <button
              type="button"
              onClick={() => setDetailTab('wire')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full font-sans text-xs font-medium cursor-pointer transition-colors ${
                activeDetailTab === 'wire'
                  ? 'bg-white/15 text-white'
                  : 'text-[#A1A1A6] hover:text-white'
              }`}
            >
              <Binary className="w-3.5 h-3.5" />
              Wire Bytes &amp; Accounts
            </button>
          </div>

          {decoded && (
            <span className="font-mono text-xs text-[#A1A1A6] hidden sm:inline">
              {decoded.instructionName} · {decoded.accounts.length} accounts · {decoded.version}
            </span>
          )}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeDetailTab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18 }}
            className="p-5 sm:p-6"
          >
            {activeDetailTab === 'mutations' && hasMutations && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {report.mutations.findings.map((finding, idx) => (
                  <MutationFindingCard
                    key={`${finding.targetField}-${idx}`}
                    finding={finding}
                  />
                ))}
              </div>
            )}

            {activeDetailTab === 'assertions' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div>
                  <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#A1A1A6] mb-2.5">
                    01 · Intent → Message Checks
                  </div>
                  <div className="rounded-2xl liquid-well overflow-hidden">
                    {report.messageLayer.comparisons.length > 0 ? (
                      report.messageLayer.comparisons.map((cmp, idx) => (
                        <ComparisonRow key={`msg-${cmp.field}-${idx}`} item={cmp} />
                      ))
                    ) : (
                      <div className="p-4 font-sans text-xs text-amber-300">
                        {report.messageLayer.errorMessage ?? 'Skipped due to safety guard.'}
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#A1A1A6] mb-2.5">
                    02 · Message → Preview Checks
                  </div>
                  <div className="rounded-2xl liquid-well overflow-hidden">
                    {report.previewLayer.comparisons.length > 0 ? (
                      report.previewLayer.comparisons.map((cmp, idx) => (
                        <ComparisonRow key={`prev-${cmp.field}-${idx}`} item={cmp} />
                      ))
                    ) : (
                      <div className="p-4 font-sans text-xs text-amber-300">
                        {report.previewLayer.errorMessage ?? 'Preview assertions unavailable.'}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeDetailTab === 'wire' &&
              (decoded ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  <div className="lg:col-span-6 space-y-4">
                    <div>
                      <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#A1A1A6] mb-2">
                        Decoded Arguments
                      </div>
                      <div className="rounded-2xl liquid-well divide-y divide-white/[0.06] font-mono text-xs overflow-hidden">
                        {Object.entries(decoded.args).map(([k, v]) => (
                          <div key={k} className="flex items-center justify-between gap-2 px-4 py-3">
                            <span className="text-[#A1A1A6]">{k}</span>
                            <span className="text-white break-all text-right">{v}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#A1A1A6] flex items-center gap-1.5">
                          <Code2 className="w-4 h-4" />
                          Compiled Wire Payload
                        </span>
                        <div className="inline-flex p-0.5 rounded-full bg-black/50 border border-white/10">
                          {(['hex', 'base64'] as const).map((enc) => (
                            <button
                              key={enc}
                              type="button"
                              onClick={() => setRawEncoding(enc)}
                              className={`px-3 py-1 rounded-full font-mono text-[11px] uppercase cursor-pointer transition-colors ${
                                rawEncoding === enc
                                  ? 'bg-white/15 text-white'
                                  : 'text-[#A1A1A6] hover:text-white'
                              }`}
                            >
                              {enc}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="rounded-2xl liquid-well p-4 font-mono text-xs text-[#D1D1D6] break-all leading-relaxed max-h-40 overflow-y-auto">
                        {rawEncoding === 'hex'
                          ? base64ToHex(decoded.rawMessageBase64) || decoded.rawMessageHexPreview
                          : decoded.rawMessageBase64}
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-6">
                    <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#A1A1A6] mb-2">
                      Account Keys &amp; Roles ({decoded.accounts.length})
                    </div>
                    <div className="rounded-2xl liquid-well divide-y divide-white/[0.06] overflow-hidden max-h-80 overflow-y-auto">
                      {decoded.accounts.map((acc, idx) => {
                        const isSigner = acc.role.toLowerCase().includes('signer');
                        return (
                          <div key={`${acc.name}-${idx}`} className="px-4 py-3 font-mono text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-white font-medium truncate">
                                [{idx}] {acc.name}
                              </span>
                              <span
                                className={`text-[10px] uppercase px-2.5 py-0.5 rounded-full border shrink-0 ${
                                  isSigner
                                    ? 'border-amber-400/40 bg-amber-500/12 text-amber-300'
                                    : 'border-white/10 bg-white/[0.04] text-[#A1A1A6]'
                                }`}
                              >
                                {acc.role}
                              </span>
                            </div>
                            <div className="text-[11px] text-[#A1A1A6] mt-1 break-all">
                              {acc.address}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl liquid-well p-5 font-sans text-sm text-[#A1A1A6]">
                  Wire message could not be decoded into safe structured fields.
                </div>
              ))}
          </motion.div>
        </AnimatePresence>
      </section>
    </div>
  );
}
