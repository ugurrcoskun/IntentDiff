'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertOctagon,
  AlertTriangle,
  Binary,
  CheckCircle2,
  ChevronDown,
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
  if (status === 'PASS') return <CheckCircle2 className={`${className} text-[#30D158]`} />;
  if (status === 'FAIL') return <XCircle className={`${className} text-[#FF453A]`} />;
  return <AlertTriangle className={`${className} text-[#FF9F0A]`} />;
}

function ComparisonRow({ item }: { item: FieldComparison }) {
  return (
    <div className="px-5 py-3.5 border-b border-white/[0.06] last:border-b-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
      <div className="min-w-0">
        <div className="flex items-center gap-2.5">
          <StatusIcon status={item.status} className="w-4 h-4 shrink-0" />
          <span className="font-sans text-sm font-medium text-white truncate">
            {item.label}
          </span>
        </div>
        {item.reason && (
          <p className="mt-1 font-sans text-xs text-[#A1A1A6] pl-6.5 leading-relaxed">
            {item.reason}
          </p>
        )}
      </div>

      <div className="flex items-center gap-2.5 font-mono text-xs pl-6.5 sm:pl-0 shrink-0">
        <span className="text-[#8E8E93] truncate max-w-[150px]" title={item.expected}>
          {item.expected.length > 20 ? truncateAddress(item.expected, 7, 5) : item.expected}
        </span>
        <span className="text-[#48484A]">→</span>
        <span
          title={item.actual ?? 'Omitted'}
          className={`font-medium truncate max-w-[170px] ${
            item.status === 'PASS'
              ? 'text-[#30D158]'
              : item.status === 'FAIL'
                ? 'text-[#FF453A]'
                : 'text-[#FF9F0A]'
          }`}
        >
          {item.actual
            ? item.actual.length > 20
              ? truncateAddress(item.actual, 7, 5)
              : item.actual
            : 'Omitted'}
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
          ? 'border-[#FF453A]/45 bg-[#FF453A]/[0.08]'
          : 'border-white/[0.08] bg-[#121216]'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`w-2 h-2 rounded-full shrink-0 ${palette.dot}`} />
          <span className="font-sans text-sm font-semibold text-white">
            {finding.targetField}
          </span>
          <span className="font-sans text-xs text-[#A1A1A6] truncate">
            · {finding.mutationDescription}
          </span>
        </div>
        <span
          className={`font-mono text-[11px] uppercase px-2.5 py-0.5 rounded-full border ${palette.bg} ${palette.text} ${palette.border}`}
        >
          {finding.status === 'BLIND_SPOT' ? 'Blind Spot' : 'Visible'}
        </span>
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
  const [showTechnical, setShowTechnical] = useState(false);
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
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Apple Clean Header + Segmented Scenario Picker */}
      <section aria-label="Preset Verification Scenarios" className="space-y-4">
        <div>
          <h1 className="font-serif text-4xl sm:text-[46px] leading-[1.02] tracking-[-0.025em] text-white">
            Signing <em className="italic font-normal text-[#D3CFF4]">Inspector</em>
          </h1>
          <p className="text-[15px] text-[#A1A1A6] mt-1">
            Pick a scenario to verify that the wallet screen matches what the user intends to sign.
          </p>
        </div>

        {/* Apple Segmented Control Strip */}
        <div className="inline-flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-[#121216] border border-white/[0.08]">
          {presets.map((entry) => {
            const isSelected = entry.id === activeEntry.id;
            const statusStyle = getStatusPalette(entry.report.overallStatus);
            return (
              <button
                key={entry.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelectPreset(entry.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl font-sans text-[13px] font-medium transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-white/[0.14] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]'
                    : 'text-[#A1A1A6] hover:text-white hover:bg-white/[0.05]'
                }`}
              >
                <span className={`w-2 h-2 rounded-full shrink-0 ${statusStyle.dot}`} />
                <span>{entry.descriptor.title || entry.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Calm 2-Column Apple Stage */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: Clean Verdict & Apple Grouped Inset Summary */}
        <div className="lg:col-span-7">
          <div className="liquid-glass rounded-[30px] p-6 sm:p-7 space-y-6 relative overflow-hidden">
            <BorderBeam
              tone={report.overallStatus === 'FAIL' ? 'danger' : 'titanium'}
              duration={report.overallStatus === 'FAIL' ? 7 : 12}
            />

            {/* Simple Verdict Pill */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span
                className={`inline-flex items-center gap-2 font-sans text-xs font-semibold px-3.5 py-1.5 rounded-full border ${overallPalette.bg} ${overallPalette.text} ${overallPalette.border}`}
              >
                {report.overallStatus === 'PASS' ? (
                  <ShieldCheck className="w-4 h-4" />
                ) : report.overallStatus === 'FAIL' ? (
                  <ShieldAlert className="w-4 h-4" />
                ) : (
                  <AlertTriangle className="w-4 h-4" />
                )}
                {report.overallStatus === 'PASS'
                  ? 'Verified · Exit 0'
                  : report.overallStatus === 'FAIL'
                    ? 'Blocked · Exit 1'
                    : 'Guarded · Exit 1'}
              </span>

              {/* Minimal 3-Dot Layer Summary */}
              <div className="flex items-center gap-3 font-sans text-xs text-[#A1A1A6]">
                <span className="inline-flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${msgPalette.dot}`} />
                  Message
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${prevPalette.dot}`} />
                  Screen
                </span>
                {report.mutations.executed && (
                  <span className="inline-flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${mutPalette.dot}`} />
                    Mutations
                  </span>
                )}
              </div>
            </div>

            {/* Friendly Human Verdict */}
            <div className="space-y-2">
              <h2 className="font-display font-semibold text-2xl sm:text-[26px] text-white tracking-[-0.025em] leading-snug">
                {diagnosis.headline}
              </h2>
              <p className="text-[15px] text-[#D1D1D6] leading-relaxed">
                {report.messageLayer.errorMessage ?? diagnosis.detail}
              </p>
            </div>

            {report.messageLayer.errorCode && (
              <div className="rounded-2xl p-4 border border-[#FF9F0A]/35 bg-[#FF9F0A]/[0.09] flex items-start gap-3 font-sans text-xs text-[#FFE5B4]">
                <AlertOctagon className="w-4 h-4 text-[#FF9F0A] shrink-0 mt-0.5" />
                <div>
                  <strong className="block font-mono text-[11px] text-[#FF9F0A] mb-0.5">
                    {report.messageLayer.errorCode}
                  </strong>
                  <span>{report.messageLayer.errorMessage}</span>
                </div>
              </div>
            )}

            {/* Apple iOS Grouped Inset List for User Intent */}
            <div className="rounded-2xl bg-[#0D0D11]/90 border border-white/[0.08] divide-y divide-white/[0.06] overflow-hidden">
              {intentEntries.map(([key, value]) => (
                <div
                  key={key}
                  className="flex items-center justify-between gap-4 px-5 py-3.5 text-sm"
                >
                  <span className="font-sans text-[13px] text-[#A1A1A6] shrink-0">
                    {key}
                  </span>
                  <span
                    title={value}
                    className="font-mono text-[13px] text-white font-medium text-right break-all"
                  >
                    {value.length > 30 ? truncateAddress(value, 9, 7) : value}
                  </span>
                </div>
              ))}
            </div>

            {/* Clean Apple Action Buttons */}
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
                className="liquid-btn-secondary inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-sans font-medium cursor-pointer"
              >
                <FileText className="w-4 h-4 text-[#A1A1A6]" />
                PR Report
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT: Focal 3D Apple Secure Enclave Card */}
        <div className="lg:col-span-5 group/tilt">
          <TiltGlassCard
            intensity={5}
            glareColor={
              report.mutations.blindSpotCount > 0 || report.overallStatus === 'FAIL'
                ? 'rgba(255, 69, 58, 0.14)'
                : 'rgba(255, 255, 255, 0.14)'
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

      {/* Collapsible macOS Technical Details Accordion (Starts Closed for Calm UI!) */}
      <section className="rounded-[26px] bg-[#111115]/90 border border-white/[0.09] overflow-hidden">
        <button
          type="button"
          onClick={() => setShowTechnical((v) => !v)}
          aria-expanded={showTechnical}
          className="w-full px-6 py-4 flex items-center justify-between gap-4 hover:bg-white/[0.03] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <Binary className="w-4 h-4 text-[#A1A1A6]" />
            <span className="font-sans text-sm font-medium text-white">
              Technical Inspection Details
            </span>
            <span className="hidden sm:inline font-mono text-xs text-[#8E8E93]">
              {hasMutations ? `${report.mutations.findings.length} mutations · ` : ''}
              {report.messageLayer.comparisons.length + report.previewLayer.comparisons.length} assertions
              {decoded ? ` · ${decoded.accounts.length} accounts` : ''}
            </span>
          </div>
          <ChevronDown
            className={`w-4 h-4 text-[#A1A1A6] transition-transform duration-200 ${
              showTechnical ? 'rotate-180' : ''
            }`}
          />
        </button>

        <AnimatePresence initial={false}>
          {showTechnical && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden border-t border-white/[0.07]"
            >
              <div className="p-5 sm:p-6 space-y-5">
                <div className="inline-flex p-1 rounded-xl bg-black/50 border border-white/[0.08]">
                  {hasMutations && (
                    <button
                      type="button"
                      onClick={() => setDetailTab('mutations')}
                      className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg font-sans text-xs font-medium cursor-pointer transition-colors ${
                        activeDetailTab === 'mutations'
                          ? 'bg-white/14 text-white'
                          : 'text-[#A1A1A6] hover:text-white'
                      }`}
                    >
                      <FlaskConical className="w-3.5 h-3.5" />
                      Mutations ({report.mutations.findings.length})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setDetailTab('assertions')}
                    className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg font-sans text-xs font-medium cursor-pointer transition-colors ${
                      activeDetailTab === 'assertions'
                        ? 'bg-white/14 text-white'
                        : 'text-[#A1A1A6] hover:text-white'
                    }`}
                  >
                    <ListChecks className="w-3.5 h-3.5" />
                    Assertions
                  </button>
                  <button
                    type="button"
                    onClick={() => setDetailTab('wire')}
                    className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg font-sans text-xs font-medium cursor-pointer transition-colors ${
                      activeDetailTab === 'wire'
                        ? 'bg-white/14 text-white'
                        : 'text-[#A1A1A6] hover:text-white'
                    }`}
                  >
                    <Code2 className="w-3.5 h-3.5" />
                    Wire Bytes &amp; Accounts
                  </button>
                </div>

                {activeDetailTab === 'mutations' && hasMutations && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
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
                    <div className="rounded-2xl bg-[#0B0B0E] border border-white/[0.07] overflow-hidden">
                      <div className="px-5 py-3 border-b border-white/[0.06] font-sans text-xs font-medium text-[#A1A1A6]">
                        Intent → Message Checks
                      </div>
                      {report.messageLayer.comparisons.length > 0 ? (
                        report.messageLayer.comparisons.map((cmp, idx) => (
                          <ComparisonRow key={`msg-${cmp.field}-${idx}`} item={cmp} />
                        ))
                      ) : (
                        <div className="p-4 font-sans text-xs text-[#FF9F0A]">
                          {report.messageLayer.errorMessage ?? 'Skipped due to safety guard.'}
                        </div>
                      )}
                    </div>

                    <div className="rounded-2xl bg-[#0B0B0E] border border-white/[0.07] overflow-hidden">
                      <div className="px-5 py-3 border-b border-white/[0.06] font-sans text-xs font-medium text-[#A1A1A6]">
                        Message → Preview Checks
                      </div>
                      {report.previewLayer.comparisons.length > 0 ? (
                        report.previewLayer.comparisons.map((cmp, idx) => (
                          <ComparisonRow key={`prev-${cmp.field}-${idx}`} item={cmp} />
                        ))
                      ) : (
                        <div className="p-4 font-sans text-xs text-[#FF9F0A]">
                          {report.previewLayer.errorMessage ?? 'Preview assertions unavailable.'}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {activeDetailTab === 'wire' &&
                  (decoded ? (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                      <div className="lg:col-span-6 space-y-4">
                        <div className="rounded-2xl bg-[#0B0B0E] border border-white/[0.07] divide-y divide-white/[0.06] font-mono text-xs overflow-hidden">
                          {Object.entries(decoded.args).map(([k, v]) => (
                            <div key={k} className="flex items-center justify-between gap-2 px-4 py-3">
                              <span className="text-[#A1A1A6]">{k}</span>
                              <span className="text-white break-all text-right">{v}</span>
                            </div>
                          ))}
                        </div>

                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="font-sans text-xs font-medium text-[#A1A1A6]">
                              Compiled Wire Payload
                            </span>
                            <div className="inline-flex p-0.5 rounded-lg bg-black/50 border border-white/10">
                              {(['hex', 'base64'] as const).map((enc) => (
                                <button
                                  key={enc}
                                  type="button"
                                  onClick={() => setRawEncoding(enc)}
                                  className={`px-2.5 py-0.5 rounded-md font-mono text-[11px] uppercase cursor-pointer ${
                                    rawEncoding === enc
                                      ? 'bg-white/15 text-white'
                                      : 'text-[#8E8E93] hover:text-white'
                                  }`}
                                >
                                  {enc}
                                </button>
                              ))}
                            </div>
                          </div>
                          <div className="rounded-2xl bg-[#0B0B0E] border border-white/[0.07] p-4 font-mono text-xs text-[#D1D1D6] break-all leading-relaxed max-h-36 overflow-y-auto">
                            {rawEncoding === 'hex'
                              ? base64ToHex(decoded.rawMessageBase64) || decoded.rawMessageHexPreview
                              : decoded.rawMessageBase64}
                          </div>
                        </div>
                      </div>

                      <div className="lg:col-span-6 rounded-2xl bg-[#0B0B0E] border border-white/[0.07] divide-y divide-white/[0.06] overflow-hidden max-h-72 overflow-y-auto">
                        {decoded.accounts.map((acc, idx) => (
                          <div key={`${acc.name}-${idx}`} className="px-4 py-3 font-mono text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-white font-medium truncate">
                                [{idx}] {acc.name}
                              </span>
                              <span className="text-[10px] uppercase px-2 py-0.5 rounded-full bg-white/[0.06] text-[#A1A1A6] shrink-0">
                                {acc.role}
                              </span>
                            </div>
                            <div className="text-[11px] text-[#8E8E93] mt-1 break-all">
                              {acc.address}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-2xl bg-[#0B0B0E] border border-white/[0.07] p-5 font-sans text-sm text-[#A1A1A6]">
                      Wire message could not be decoded into safe structured fields.
                    </div>
                  ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    </div>
  );
}
