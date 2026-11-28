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

export function FlowCollapseView() {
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
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Clean Apple Header + Inline iOS Risk Switch */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl sm:text-[46px] leading-[1.02] tracking-[-0.025em] text-white">
            sRFC 41 <em className="italic font-normal text-[#D3CFF4]">Flow Collapse</em>
          </h1>
          <p className="text-[15px] text-[#A1A1A6] mt-1">
            Collapses 5 raw Solana instructions into 1 readable user intent — halting on hidden risk.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {malicious && (
            <div className="inline-flex p-1 rounded-xl bg-[#121216] border border-[#FF453A]/35">
              {(['approve', 'transfer'] as const).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  onClick={() => setRiskKind(kind)}
                  className={`px-3.5 py-1.5 rounded-lg font-sans text-xs font-medium cursor-pointer transition-colors ${
                    riskKind === kind
                      ? 'bg-[#FF453A]/20 text-[#FF453A]'
                      : 'text-[#A1A1A6] hover:text-white'
                  }`}
                >
                  {kind === 'approve' ? 'Hidden Approve' : 'Hidden Transfer'}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => setMalicious((v) => !v)}
            aria-pressed={malicious}
            className="inline-flex items-center gap-3 px-4 py-2 rounded-2xl bg-[#121216] border border-white/[0.09] cursor-pointer"
          >
            <span className="font-sans text-xs font-medium text-white">Simulate Hidden Risk</span>
            <div
              className={`w-11 h-6 rounded-full p-[2px] flex items-center transition-colors ${
                malicious ? 'bg-[#FF453A] justify-end' : 'bg-white/[0.16] justify-start'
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
        <div className="rounded-2xl border border-[#FF453A]/50 bg-[#FF453A]/10 p-4 font-sans text-sm text-[#FFD0CD]">
          {error}
        </div>
      )}

      {/* Clean 2-Column Before -> After Apple Sheet */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: Raw 5-Step Grouped List */}
        <div className="lg:col-span-6 rounded-[28px] bg-[#121216] border border-white/[0.09] overflow-hidden">
          <div className="px-5 py-4 border-b border-white/[0.07] flex items-center justify-between">
            <span className="font-display font-semibold text-base text-white">
              Raw Instructions ({report?.rawInstructionCount ?? 5})
            </span>
            <span className="font-sans text-xs text-[#8E8E93]">Before collapse</span>
          </div>

          <div className="divide-y divide-white/[0.06]">
            {loading && !report ? (
              <div className="p-10 flex items-center justify-center gap-2 font-sans text-sm text-[#A1A1A6]">
                <Loader2 className="w-4 h-4 animate-spin" />
                Evaluating flow…
              </div>
            ) : (
              report?.steps.map((step) => {
                const isRisk = step.category === 'hidden_risk';
                const isValue = step.category === 'value_flow';
                return (
                  <div
                    key={step.index}
                    className={`px-5 py-4 space-y-1.5 ${
                      isRisk ? 'bg-[#FF453A]/[0.09]' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[13px] font-medium text-white truncate">
                        {step.index + 1}. {step.programName}::{step.instructionName}
                      </span>
                      <span
                        className={`font-sans text-[11px] font-medium px-2.5 py-0.5 rounded-full shrink-0 ${
                          isRisk
                            ? 'bg-[#FF453A]/20 text-[#FF453A]'
                            : isValue
                              ? 'bg-[#30D158]/15 text-[#30D158]'
                              : 'bg-white/[0.06] text-[#8E8E93]'
                        }`}
                      >
                        {isRisk ? 'Hidden Risk' : isValue ? 'Value' : 'Scaffolding'}
                      </span>
                    </div>
                    <p className="font-sans text-xs text-[#A1A1A6] leading-relaxed">
                      {step.summary}
                    </p>
                    {step.flaggedRisk && (
                      <div className="pt-1 flex items-start gap-2 font-sans text-xs text-[#FF453A]">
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

        {/* RIGHT: Collapsed Net User Intent Apple Card */}
        <div
          className={`lg:col-span-6 liquid-glass rounded-[28px] p-6 sm:p-7 space-y-6 border ${
            isRiskDetected ? 'border-[#FF453A]/55' : 'border-white/15'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-display font-semibold text-base text-white">
              Collapsed User Intent ({report?.rawInstructionCount ?? 5} →{' '}
              {report?.collapsedIntentCount ?? 1})
            </span>
            <span
              className={`inline-flex items-center gap-1.5 font-sans text-xs font-semibold px-3 py-1 rounded-full ${
                isRiskDetected
                  ? 'bg-[#FF453A]/18 text-[#FF453A]'
                  : 'bg-[#30D158]/15 text-[#30D158]'
              }`}
            >
              {isRiskDetected ? (
                <ShieldAlert className="w-3.5 h-3.5" />
              ) : (
                <ShieldCheck className="w-3.5 h-3.5" />
              )}
              {isRiskDetected ? 'Risk Halted' : 'Safe Collapse'}
            </span>
          </div>

          {report ? (
            <>
              <div className="rounded-2xl bg-black/50 border border-white/[0.08] p-5">
                <div className="font-sans text-xs text-[#A1A1A6] mb-1.5">
                  What the user actually sees
                </div>
                <p className="font-display font-semibold text-xl text-white leading-snug [overflow-wrap:anywhere]">
                  {report.collapsedSentence}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {report.netFlows.map((nf, idx) => (
                  <div
                    key={`${nf.asset}-${idx}`}
                    className="rounded-2xl bg-[#0D0D11] border border-white/[0.08] p-4"
                  >
                    <div className="font-sans text-xs text-[#A1A1A6] flex items-center gap-1">
                      {nf.direction === 'in' ? (
                        <ArrowDownRight className="w-3.5 h-3.5 text-[#30D158]" />
                      ) : (
                        <ArrowUpRight className="w-3.5 h-3.5 text-[#A1A1A6]" />
                      )}
                      {nf.direction === 'in' ? 'Receive (Min)' : 'Spend'}
                    </div>
                    <div
                      className={`font-mono text-lg font-bold mt-1.5 ${
                        nf.direction === 'in' ? 'text-[#30D158]' : 'text-white'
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
                <div className="rounded-2xl border border-[#FF453A]/50 bg-[#FF453A]/[0.11] p-4 space-y-2">
                  <div className="flex items-center gap-2 font-sans text-xs font-semibold text-[#FF453A]">
                    <AlertOctagon className="w-4 h-4 shrink-0" />
                    Unplanned leakage blocked ({report.hiddenRisks.length})
                  </div>
                  <ul className="space-y-1.5 font-sans text-xs text-[#FFD0CD]">
                    {report.hiddenRisks.map((risk, idx) => (
                      <li key={idx}>• {risk}</li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="rounded-2xl border border-[#30D158]/30 bg-[#30D158]/[0.08] p-4 font-sans text-sm text-[#B8F5C8] flex items-center gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-[#30D158] shrink-0" />
                  <span>All {report.rawInstructionCount} instructions match the expected flow.</span>
                </div>
              )}
            </>
          ) : (
            <div className="py-10 font-sans text-sm text-[#A1A1A6] text-center">
              Loading sRFC 41 flow…
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
