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
  truncateAddress,
} from '@/lib/format';
import { useLocale } from '@/lib/i18n';
import { TiltGlassCard } from './LiquidMotion';
import { WalletMockCard } from './WalletMockCard';

const PRESET_TITLES_TR: Record<string, string> = {
  'swap-pass': 'Sağlıklı Takas (100 USDC → min 0.62 SOL)',
  'swap-builder-drift': 'Builder Slippage Hatası (Niyet 0.62 → Mesaj 0.60 SOL)',
  'swap-decimal-drift': 'IDL Ondalık Kayması (Mesaj 0.62 → Ekran 6.2 SOL)',
  'swap-blind-spot': 'Gizli Slippage Kör Noktası (minAmountOut atlandı)',
  'stake-legacy-bug': 'Stake Çekim: Eski Clock Yerleşimi ve Ekstra İmzacı',
};

interface SigningDiffViewProps {
  presets: PresetRunEntry[];
  selectedPresetId: string;
  onSelectPreset: (id: string) => void;
  onOpenPrMarkdown: (entry: PresetRunEntry) => void;
  onJumpToMutationLab: (entry: PresetRunEntry) => void;
}

type DetailTab = 'mutations' | 'assertions' | 'wire';

function lightBadge(status: CheckStatus | 'BLIND_SPOT' | 'VISIBLE_CHANGE') {
  if (status === 'PASS' || status === 'VISIBLE_CHANGE') {
    return {
      pill: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      dot: 'bg-emerald-500',
    };
  }
  if (status === 'FAIL' || status === 'BLIND_SPOT') {
    return {
      pill: 'bg-red-50 text-red-700 border-red-200',
      dot: 'bg-red-500',
    };
  }
  return {
    pill: 'bg-amber-50 text-amber-700 border-amber-200',
    dot: 'bg-amber-500',
  };
}

function StatusIcon({
  status,
  className = 'w-4 h-4',
}: {
  status: CheckStatus;
  className?: string;
}) {
  if (status === 'PASS') return <CheckCircle2 className={`${className} text-emerald-600`} />;
  if (status === 'FAIL') return <XCircle className={`${className} text-red-600`} />;
  return <AlertTriangle className={`${className} text-amber-600`} />;
}

function ComparisonRow({ item, isTr }: { item: FieldComparison; isTr: boolean }) {
  return (
    <div className="px-5 py-3.5 border-b border-black/[0.06] last:border-b-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
      <div className="min-w-0">
        <div className="flex items-center gap-2.5">
          <StatusIcon status={item.status} className="w-4 h-4 shrink-0" />
          <span className="font-sans text-sm font-medium text-[#0A0A0D] truncate">
            {item.label}
          </span>
        </div>
        {item.reason && (
          <p className="mt-1 font-sans text-xs text-[#52525B] pl-6.5 leading-relaxed">
            {item.reason}
          </p>
        )}
      </div>

      <div className="flex items-center gap-2.5 font-mono text-xs pl-6.5 sm:pl-0 shrink-0">
        <span className="text-[#71717A] truncate max-w-[150px]" title={item.expected}>
          {item.expected.length > 20 ? truncateAddress(item.expected, 7, 5) : item.expected}
        </span>
        <span className="text-[#A1A1AA]">→</span>
        <span
          title={item.actual ?? (isTr ? 'Gizlendi' : 'Omitted')}
          className={`font-semibold truncate max-w-[170px] ${
            item.status === 'PASS'
              ? 'text-emerald-700'
              : item.status === 'FAIL'
                ? 'text-red-600'
                : 'text-amber-700'
          }`}
        >
          {item.actual
            ? item.actual.length > 20
              ? truncateAddress(item.actual, 7, 5)
              : item.actual
            : isTr
              ? 'Gizlendi'
              : 'Omitted'}
        </span>
      </div>
    </div>
  );
}

function MutationFindingCard({ finding, isTr }: { finding: MutationFinding; isTr: boolean }) {
  const isBlindSpot = finding.status === 'BLIND_SPOT';
  const style = lightBadge(finding.status === 'BLIND_SPOT' ? 'BLIND_SPOT' : 'VISIBLE_CHANGE');
  return (
    <div
      className={`rounded-2xl p-4.5 border transition-colors ${
        isBlindSpot
          ? 'border-red-200 bg-red-50/70'
          : 'border-black/[0.07] bg-white'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`w-2 h-2 rounded-full shrink-0 ${style.dot}`} />
          <span className="font-sans text-sm font-semibold text-[#0A0A0D]">
            {finding.targetField}
          </span>
          <span className="font-sans text-xs text-[#52525B] truncate">
            · {finding.mutationDescription}
          </span>
        </div>
        <span
          className={`font-mono text-[11px] uppercase px-2.5 py-0.5 rounded-full border ${style.pill}`}
        >
          {isBlindSpot ? (isTr ? 'Kör Nokta' : 'Blind Spot') : isTr ? 'Görünür' : 'Visible'}
        </span>
      </div>

      <p className="font-sans text-xs text-[#3F3F46] leading-relaxed">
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
  const { locale } = useLocale();
  const isTr = locale === 'tr';
  const [showTechnical, setShowTechnical] = useState(false);
  const [detailTab, setDetailTab] = useState<DetailTab>('mutations');
  const [rawEncoding, setRawEncoding] = useState<'hex' | 'base64'>('hex');

  const activeEntry =
    presets.find((p) => p.id === selectedPresetId) ?? presets[0] ?? null;

  if (!activeEntry) {
    return (
      <div className="apple-glass-light rounded-3xl p-10 text-center font-sans text-sm text-[#52525B]">
        {isTr
          ? '@intentdiff/core üzerinden canlı senaryo yüklenemedi.'
          : 'No live presets loaded from @intentdiff/core.'}
      </div>
    );
  }

  const { report } = activeEntry;
  const overallStyle = lightBadge(report.overallStatus);
  const msgStyle = lightBadge(report.messageLayer.status);
  const prevStyle = lightBadge(report.previewLayer.status);
  const mutStyle = lightBadge(report.mutations.status);
  const diagnosis = getLayerDiagnosis(
    report.messageLayer.status,
    report.previewLayer.status,
    report.mutations.blindSpotCount,
    locale,
  );
  const decoded = report.messageLayer.decoded;
  const intentEntries = Object.entries(report.intent);

  const hasMutations = report.mutations.executed && report.mutations.findings.length > 0;
  const activeDetailTab: DetailTab =
    detailTab === 'mutations' && !hasMutations ? 'assertions' : detailTab;

  return (
    <div className="space-y-6">
      {/* Editorial Serif Header + Apple Light Segmented Picker */}
      <section aria-label="Preset Verification Scenarios" className="space-y-4">
        <div>
          <h1 className="font-serif text-4xl sm:text-[46px] leading-[1.02] tracking-[-0.025em] text-[#0A0A0D]">
            {isTr ? (
              <>
                İmza <em className="italic font-normal">Denetleyici</em>
              </>
            ) : (
              <>
                Signing <em className="italic font-normal">Inspector</em>
              </>
            )}
          </h1>
          <p className="text-[15px] text-[#52525B] mt-1.5">
            {isTr
              ? 'Cüzdan ekranının kullanıcının imzalamak istediği işlemle eşleştiğini doğrulamak için bir senaryo seçin.'
              : 'Pick a scenario to verify that the wallet screen matches what the user intends to sign.'}
          </p>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-black/[0.045] border border-black/[0.06]">
          {presets.map((entry) => {
            const isSelected = entry.id === activeEntry.id;
            const st = lightBadge(entry.report.overallStatus);
            const label =
              isTr && PRESET_TITLES_TR[entry.id]
                ? PRESET_TITLES_TR[entry.id]
                : entry.descriptor.title || entry.label;
            return (
              <button
                key={entry.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelectPreset(entry.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl font-sans text-[13px] font-medium transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-white text-[#0A0A0D] shadow-sm border border-black/[0.07]'
                    : 'text-[#52525B] hover:text-[#0A0A0D] hover:bg-white/50 border border-transparent'
                }`}
              >
                <span className={`w-2 h-2 rounded-full shrink-0 ${st.dot}`} />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Calm 2-Column Apple Light Stage */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7">
          <div className="apple-glass-light rounded-[30px] p-6 sm:p-7 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span
                className={`inline-flex items-center gap-2 font-sans text-xs font-semibold px-3.5 py-1.5 rounded-full border ${overallStyle.pill}`}
              >
                {report.overallStatus === 'PASS' ? (
                  <ShieldCheck className="w-4 h-4" />
                ) : report.overallStatus === 'FAIL' ? (
                  <ShieldAlert className="w-4 h-4" />
                ) : (
                  <AlertTriangle className="w-4 h-4" />
                )}
                {report.overallStatus === 'PASS'
                  ? isTr
                    ? 'Doğrulandı · Exit 0'
                    : 'Verified · Exit 0'
                  : report.overallStatus === 'FAIL'
                    ? isTr
                      ? 'Engellendi · Exit 1'
                      : 'Blocked · Exit 1'
                    : isTr
                      ? 'Korumalı · Exit 1'
                      : 'Guarded · Exit 1'}
              </span>

              <div className="flex items-center gap-3.5 font-sans text-xs font-medium text-[#52525B]">
                <span className="inline-flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${msgStyle.dot}`} />
                  {isTr ? 'Mesaj' : 'Message'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${prevStyle.dot}`} />
                  {isTr ? 'Ekran' : 'Screen'}
                </span>
                {report.mutations.executed && (
                  <span className="inline-flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${mutStyle.dot}`} />
                    {isTr ? 'Mutasyonlar' : 'Mutations'}
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="font-serif text-3xl text-[#0A0A0D] tracking-[-0.02em] leading-tight">
                {diagnosis.headline}
              </h2>
              <p className="text-[15px] text-[#3F3F46] leading-relaxed">
                {isTr ? diagnosis.detail : (report.messageLayer.errorMessage ?? diagnosis.detail)}
              </p>
            </div>

            {report.messageLayer.errorCode && (
              <div className="rounded-2xl p-4 border border-amber-200 bg-amber-50 flex items-start gap-3 font-sans text-xs text-amber-900">
                <AlertOctagon className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="block font-mono text-[11px] text-amber-800 mb-0.5">
                    {report.messageLayer.errorCode}
                  </strong>
                  <span>{report.messageLayer.errorMessage}</span>
                </div>
              </div>
            )}

            {/* Apple iOS Light Grouped Inset List */}
            <div className="rounded-2xl apple-well-light divide-y divide-black/[0.06] overflow-hidden">
              {intentEntries.map(([key, value]) => (
                <div
                  key={key}
                  className="flex items-center justify-between gap-4 px-5 py-3.5 text-sm"
                >
                  <span className="font-sans text-[13px] font-medium text-[#52525B] shrink-0">
                    {key}
                  </span>
                  <span
                    title={value}
                    className="font-mono text-[13px] text-[#0A0A0D] font-semibold text-right break-all"
                  >
                    {value.length > 30 ? truncateAddress(value, 9, 7) : value}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onJumpToMutationLab(activeEntry)}
                className="apple-btn-ink inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-sans font-semibold cursor-pointer"
              >
                <FlaskConical className="w-4 h-4" />
                {isTr ? 'Mutasyon Lab’da Test Et' : 'Test in Mutation Lab'}
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onOpenPrMarkdown(activeEntry)}
                className="apple-btn-light inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-sans font-semibold cursor-pointer"
              >
                <FileText className="w-4 h-4 text-[#52525B]" />
                {isTr ? 'PR Raporu' : 'PR Report'}
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT: 3D Apple Light Secure Enclave Card */}
        <div className="lg:col-span-5 group/tilt">
          <TiltGlassCard
            intensity={5}
            glareColor={
              report.mutations.blindSpotCount > 0 || report.overallStatus === 'FAIL'
                ? 'rgba(239, 68, 68, 0.12)'
                : 'rgba(255, 255, 255, 0.55)'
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

      {/* Collapsible macOS Light Technical Details Accordion */}
      <section className="apple-glass-light rounded-[26px] overflow-hidden">
        <button
          type="button"
          onClick={() => setShowTechnical((v) => !v)}
          aria-expanded={showTechnical}
          className="w-full px-6 py-4 flex items-center justify-between gap-4 hover:bg-black/[0.025] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <Binary className="w-4 h-4 text-[#52525B]" />
            <span className="font-sans text-sm font-semibold text-[#0A0A0D]">
              {isTr ? 'Teknik İnceleme Detayları' : 'Technical Inspection Details'}
            </span>
            <span className="hidden sm:inline font-mono text-xs text-[#71717A]">
              {hasMutations
                ? `${report.mutations.findings.length} ${isTr ? 'mutasyon' : 'mutations'} · `
                : ''}
              {report.messageLayer.comparisons.length + report.previewLayer.comparisons.length}{' '}
              {isTr ? 'kontrol' : 'assertions'}
              {decoded ? ` · ${decoded.accounts.length} ${isTr ? 'hesap' : 'accounts'}` : ''}
            </span>
          </div>
          <ChevronDown
            className={`w-4 h-4 text-[#52525B] transition-transform duration-200 ${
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
              className="overflow-hidden border-t border-black/[0.06]"
            >
              <div className="p-5 sm:p-6 space-y-5">
                <div className="inline-flex p-1 rounded-xl bg-black/[0.045] border border-black/[0.06]">
                  {hasMutations && (
                    <button
                      type="button"
                      onClick={() => setDetailTab('mutations')}
                      className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg font-sans text-xs font-medium cursor-pointer transition-colors ${
                        activeDetailTab === 'mutations'
                          ? 'bg-white text-[#0A0A0D] shadow-xs'
                          : 'text-[#52525B] hover:text-[#0A0A0D]'
                      }`}
                    >
                      <FlaskConical className="w-3.5 h-3.5" />
                      {isTr ? 'Mutasyonlar' : 'Mutations'} ({report.mutations.findings.length})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setDetailTab('assertions')}
                    className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg font-sans text-xs font-medium cursor-pointer transition-colors ${
                      activeDetailTab === 'assertions'
                        ? 'bg-white text-[#0A0A0D] shadow-xs'
                        : 'text-[#52525B] hover:text-[#0A0A0D]'
                    }`}
                  >
                    <ListChecks className="w-3.5 h-3.5" />
                    {isTr ? 'Kontroller' : 'Assertions'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDetailTab('wire')}
                    className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg font-sans text-xs font-medium cursor-pointer transition-colors ${
                      activeDetailTab === 'wire'
                        ? 'bg-white text-[#0A0A0D] shadow-xs'
                        : 'text-[#52525B] hover:text-[#0A0A0D]'
                    }`}
                  >
                    <Code2 className="w-3.5 h-3.5" />
                    {isTr ? 'Wire Byte & Hesaplar' : 'Wire Bytes & Accounts'}
                  </button>
                </div>

                {activeDetailTab === 'mutations' && hasMutations && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {report.mutations.findings.map((finding, idx) => (
                      <MutationFindingCard
                        key={`${finding.targetField}-${idx}`}
                        finding={finding}
                        isTr={isTr}
                      />
                    ))}
                  </div>
                )}

                {activeDetailTab === 'assertions' && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    <div className="rounded-2xl bg-white border border-black/[0.07] overflow-hidden">
                      <div className="px-5 py-3 border-b border-black/[0.06] font-sans text-xs font-semibold text-[#52525B] bg-black/[0.02]">
                        {isTr ? 'Niyet → Mesaj Kontrolleri' : 'Intent → Message Checks'}
                      </div>
                      {report.messageLayer.comparisons.length > 0 ? (
                        report.messageLayer.comparisons.map((cmp, idx) => (
                          <ComparisonRow
                            key={`msg-${cmp.field}-${idx}`}
                            item={cmp}
                            isTr={isTr}
                          />
                        ))
                      ) : (
                        <div className="p-4 font-sans text-xs text-amber-700">
                          {report.messageLayer.errorMessage ??
                            (isTr ? 'Güvenlik koruması nedeniyle atlandı.' : 'Skipped due to safety guard.')}
                        </div>
                      )}
                    </div>

                    <div className="rounded-2xl bg-white border border-black/[0.07] overflow-hidden">
                      <div className="px-5 py-3 border-b border-black/[0.06] font-sans text-xs font-semibold text-[#52525B] bg-black/[0.02]">
                        {isTr ? 'Mesaj → Önizleme Kontrolleri' : 'Message → Preview Checks'}
                      </div>
                      {report.previewLayer.comparisons.length > 0 ? (
                        report.previewLayer.comparisons.map((cmp, idx) => (
                          <ComparisonRow
                            key={`prev-${cmp.field}-${idx}`}
                            item={cmp}
                            isTr={isTr}
                          />
                        ))
                      ) : (
                        <div className="p-4 font-sans text-xs text-amber-700">
                          {report.previewLayer.errorMessage ??
                            (isTr
                              ? 'Önizleme kontrolleri kullanılamıyor.'
                              : 'Preview assertions unavailable.')}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {activeDetailTab === 'wire' &&
                  (decoded ? (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                      <div className="lg:col-span-6 space-y-4">
                        <div className="rounded-2xl bg-white border border-black/[0.07] divide-y divide-black/[0.06] font-mono text-xs overflow-hidden">
                          {Object.entries(decoded.args).map(([k, v]) => (
                            <div key={k} className="flex items-center justify-between gap-2 px-4 py-3">
                              <span className="text-[#52525B]">{k}</span>
                              <span className="text-[#0A0A0D] font-semibold break-all text-right">
                                {v}
                              </span>
                            </div>
                          ))}
                        </div>

                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="font-sans text-xs font-semibold text-[#52525B]">
                              {isTr ? 'Derlenen Wire Verisi' : 'Compiled Wire Payload'}
                            </span>
                            <div className="inline-flex p-0.5 rounded-lg bg-black/[0.05] border border-black/[0.07]">
                              {(['hex', 'base64'] as const).map((enc) => (
                                <button
                                  key={enc}
                                  type="button"
                                  onClick={() => setRawEncoding(enc)}
                                  className={`px-2.5 py-0.5 rounded-md font-mono text-[11px] uppercase cursor-pointer ${
                                    rawEncoding === enc
                                      ? 'bg-white text-[#0A0A0D] shadow-xs'
                                      : 'text-[#71717A] hover:text-[#0A0A0D]'
                                  }`}
                                >
                                  {enc}
                                </button>
                              ))}
                            </div>
                          </div>
                          <div className="rounded-2xl bg-white border border-black/[0.07] p-4 font-mono text-xs text-[#27272A] break-all leading-relaxed max-h-36 overflow-y-auto">
                            {rawEncoding === 'hex'
                              ? base64ToHex(decoded.rawMessageBase64) || decoded.rawMessageHexPreview
                              : decoded.rawMessageBase64}
                          </div>
                        </div>
                      </div>

                      <div className="lg:col-span-6 rounded-2xl bg-white border border-black/[0.07] divide-y divide-black/[0.06] overflow-hidden max-h-72 overflow-y-auto">
                        {decoded.accounts.map((acc, idx) => (
                          <div key={`${acc.name}-${idx}`} className="px-4 py-3 font-mono text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[#0A0A0D] font-semibold truncate">
                                [{idx}] {acc.name}
                              </span>
                              <span className="text-[10px] uppercase px-2 py-0.5 rounded-full bg-black/[0.05] text-[#52525B] shrink-0">
                                {acc.role}
                              </span>
                            </div>
                            <div className="text-[11px] text-[#71717A] mt-1 break-all">
                              {acc.address}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-2xl bg-white border border-black/[0.07] p-5 font-sans text-sm text-[#52525B]">
                      {isTr
                        ? 'Wire mesajı güvenli yapısal alanlara çözümlenemedi.'
                        : 'Wire message could not be decoded into safe structured fields.'}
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
