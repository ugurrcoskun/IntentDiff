'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertOctagon,
  ArrowDownRight,
  ArrowUpRight,
  Loader2,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { Srfc41ApiResponse, Srfc41FlowReport } from '@/lib/types';
import { useLocale } from '@/lib/i18n';

export function FlowCollapseView() {
  const { locale } = useLocale();
  const isTr = locale === 'tr';
  const [malicious, setMalicious] = useState(false);
  const [riskKind, setRiskKind] = useState<'approve' | 'transfer'>('approve');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<Srfc41FlowReport | null>(null);

  const fetchFlow = useCallback(async (injectRisk: boolean, kind: 'approve' | 'transfer') => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/srfc41', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ malicious: injectRisk, riskKind: kind }),
      });
      const json = (await res.json()) as Srfc41ApiResponse & { error?: string };
      if (!res.ok) {
        throw new Error(json.error ?? `sRFC 41 API failed (${res.status})`);
      }
      setReport(json.report);
    } catch (err) {
      setError((err as Error).message || 'Failed to analyze sRFC 41 flow.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchFlow(malicious, riskKind);
  }, [malicious, riskKind, fetchFlow]);

  const isRiskDetected = report?.status === 'RISK_DETECTED';

  return (
    <div className="space-y-6">
      {/* Editorial Serif Header + Inline iOS Risk Switch */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl sm:text-[46px] leading-[1.02] tracking-[-0.025em] text-[#0A0A0D]">
            sRFC 41 <em className="italic font-normal">{isTr ? 'Akış İndirgeme' : 'Flow Collapse'}</em>
          </h1>
          <p className="text-[15px] text-[#52525B] mt-1.5">
            {isTr
              ? '5 ham Solana komutunu tek okunabilir kullanıcı niyetine indirger — gizli risk varsa anında durdurur.'
              : 'Collapses 5 raw Solana instructions into 1 readable user intent — halting on hidden risk.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {malicious && (
            <div className="inline-flex p-1 rounded-xl bg-red-50 border border-red-200">
              {(['approve', 'transfer'] as const).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  onClick={() => setRiskKind(kind)}
                  className={`px-3.5 py-1.5 rounded-lg font-sans text-xs font-semibold cursor-pointer transition-colors ${
                    riskKind === kind
                      ? 'bg-red-600 text-white shadow-xs'
                      : 'text-red-700 hover:text-red-900'
                  }`}
                >
                  {kind === 'approve'
                    ? isTr
                      ? 'Gizli Onay (Approve)'
                      : 'Hidden Approve'
                    : isTr
                      ? 'Gizli Transfer'
                      : 'Hidden Transfer'}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => setMalicious((v) => !v)}
            aria-pressed={malicious}
            className="apple-glass-light inline-flex items-center gap-3 px-4 py-2 rounded-2xl cursor-pointer"
          >
            <span className="font-sans text-xs font-semibold text-[#0A0A0D]">
              {isTr ? 'Gizli Risk Simüle Et' : 'Simulate Hidden Risk'}
            </span>
            <div
              className={`w-11 h-6 rounded-full p-[2px] flex items-center transition-colors ${
                malicious ? 'bg-[#DC2626] justify-end' : 'bg-black/[0.15] justify-start'
              }`}
            >
              <motion.div
                layout
                transition={{ type: 'spring', stiffness: 520, damping: 32 }}
                className="w-5 h-5 rounded-full bg-white shadow"
              />
            </div>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 font-sans text-sm text-red-800">
          {error}
        </div>
      )}

      {/* Clean 2-Column Before -> After Apple Light Sheet */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 apple-glass-light rounded-[28px] overflow-hidden">
          <div className="px-5 py-4 border-b border-black/[0.06] bg-white/60 flex items-center justify-between">
            <span className="font-display font-semibold text-base text-[#0A0A0D]">
              {isTr ? 'Ham Komutlar' : 'Raw Instructions'} ({report?.rawInstructionCount ?? 5})
            </span>
            <span className="font-sans text-xs text-[#71717A]">
              {isTr ? 'İndirgeme öncesi' : 'Before collapse'}
            </span>
          </div>

          <div className="divide-y divide-black/[0.06]">
            {loading && !report ? (
              <div className="p-10 flex items-center justify-center gap-2 font-sans text-sm text-[#52525B]">
                <Loader2 className="w-4 h-4 animate-spin" />
                {isTr ? 'Akış değerlendiriliyor…' : 'Evaluating flow…'}
              </div>
            ) : (
              report?.steps.map((step) => {
                const isRisk = step.category === 'hidden_risk';
                const isValue = step.category === 'value_flow';
                return (
                  <div
                    key={step.index}
                    className={`px-5 py-4 space-y-1.5 ${isRisk ? 'bg-red-50/90' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[13px] font-semibold text-[#0A0A0D] truncate">
                        {step.index + 1}. {step.programName}::{step.instructionName}
                      </span>
                      <span
                        className={`font-sans text-[11px] font-semibold px-2.5 py-0.5 rounded-full shrink-0 border ${
                          isRisk
                            ? 'bg-red-50 text-red-700 border-red-200'
                            : isValue
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-black/[0.04] text-[#52525B] border-black/[0.06]'
                        }`}
                      >
                        {isRisk
                          ? isTr
                            ? 'Gizli Risk'
                            : 'Hidden Risk'
                          : isValue
                            ? isTr
                              ? 'Değer Akışı'
                              : 'Value'
                            : isTr
                              ? 'Altyapı'
                              : 'Scaffolding'}
                      </span>
                    </div>
                    <p className="font-sans text-xs text-[#52525B] leading-relaxed">
                      {step.summary}
                    </p>
                    {step.flaggedRisk && (
                      <div className="pt-1 flex items-start gap-2 font-sans text-xs text-red-700 font-medium">
                        <AlertOctagon className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{step.flaggedRisk}</span>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div
          className={`lg:col-span-6 apple-glass-light rounded-[28px] p-6 sm:p-7 space-y-6 border ${
            isRiskDetected ? 'border-red-300' : 'border-black/[0.08]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-display font-semibold text-base text-[#0A0A0D]">
              {isTr ? 'İndirgenmiş Kullanıcı Niyeti' : 'Collapsed User Intent'} (
              {report?.rawInstructionCount ?? 5} → {report?.collapsedIntentCount ?? 1})
            </span>
            <span
              className={`inline-flex items-center gap-1.5 font-sans text-xs font-semibold px-3 py-1 rounded-full border ${
                isRiskDetected
                  ? 'bg-red-50 text-red-700 border-red-200'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
              }`}
            >
              {isRiskDetected ? (
                <ShieldAlert className="w-3.5 h-3.5" />
              ) : (
                <ShieldCheck className="w-3.5 h-3.5" />
              )}
              {isRiskDetected
                ? isTr
                  ? 'Risk Durduruldu'
                  : 'Risk Halted'
                : isTr
                  ? 'Güvenli İndirgeme'
                  : 'Safe Collapse'}
            </span>
          </div>

          {report ? (
            <>
              <div className="rounded-2xl apple-well-light p-5">
                <div className="font-sans text-xs font-medium text-[#71717A] mb-1.5">
                  {isTr ? 'Kullanıcının gerçekte gördüğü ekran' : 'What the user actually sees'}
                </div>
                <p className="font-serif text-2xl sm:text-3xl text-[#0A0A0D] leading-snug [overflow-wrap:anywhere]">
                  {report.collapsedSentence}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {report.netFlows.map((nf, idx) => (
                  <div
                    key={`${nf.asset}-${idx}`}
                    className="rounded-2xl bg-white border border-black/[0.07] p-4"
                  >
                    <div className="font-sans text-xs font-medium text-[#52525B] flex items-center gap-1">
                      {nf.direction === 'in' ? (
                        <ArrowDownRight className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <ArrowUpRight className="w-3.5 h-3.5 text-[#52525B]" />
                      )}
                      {nf.direction === 'in'
                        ? isTr
                          ? 'Alınan (Min)'
                          : 'Receive (Min)'
                        : isTr
                          ? 'Harcanan'
                          : 'Spend'}
                    </div>
                    <div
                      className={`font-mono text-lg font-bold mt-1.5 ${
                        nf.direction === 'in' ? 'text-emerald-700' : 'text-[#0A0A0D]'
                      }`}
                    >
                      {nf.direction === 'in' ? '+' : '-'}
                      {nf.amountText}
                      {nf.amountText.includes(nf.asset) ? '' : ` ${nf.asset}`}
                    </div>
                  </div>
                ))}
              </div>

              {report.hiddenRisks.length > 0 ? (
                <div className="rounded-2xl border border-red-200 bg-red-50 p-4 space-y-2">
                  <div className="flex items-center gap-2 font-sans text-xs font-semibold text-red-700">
                    <AlertOctagon className="w-4 h-4 shrink-0" />
                    {isTr
                      ? `Planlanmayan sızıntı engellendi (${report.hiddenRisks.length})`
                      : `Unplanned leakage blocked (${report.hiddenRisks.length})`}
                  </div>
                  <ul className="space-y-1.5 font-sans text-xs text-red-900">
                    {report.hiddenRisks.map((risk, idx) => (
                      <li key={idx}>• {risk}</li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 font-sans text-sm text-emerald-900 flex items-center gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    {isTr
                      ? `${report.rawInstructionCount} komutun tamamı beklenen akışla eşleşiyor.`
                      : `All ${report.rawInstructionCount} instructions match the expected flow.`}
                  </span>
                </div>
              )}
            </>
          ) : (
            <div className="py-10 font-sans text-sm text-[#52525B] text-center">
              {isTr ? 'sRFC 41 akışı yükleniyor…' : 'Loading sRFC 41 flow…'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
