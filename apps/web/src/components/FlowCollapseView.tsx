'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertOctagon,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  GitMerge,
  Layers,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import type { Srfc41ApiResponse, Srfc41FlowReport, Srfc41InstructionStep } from '@/lib/types';
import { getStatusPalette, truncateAddress } from '@/lib/format';

function StepCard({ step }: { step: Srfc41InstructionStep }) {
  const isRisk = step.category === 'hidden_risk';
  const isValue = step.category === 'value_flow';

  const borderClass = isRisk
    ? 'border-red-400/65 bg-red-500/[0.11] animate-blindspot'
    : isValue
      ? 'border-emerald-400/40 bg-emerald-500/[0.07]'
      : 'border-white/[0.08] bg-black/35 opacity-85';

  const tagClass = isRisk
    ? 'border-red-400/50 bg-red-500/15 text-red-200'
    : isValue
      ? 'border-emerald-400/40 bg-emerald-500/12 text-emerald-200'
      : 'border-white/10 bg-white/[0.04] text-[#A1A1A6]';

  const tagLabel = isRisk
    ? 'HIDDEN RISK'
    : isValue
      ? 'VALUE FLOW'
      : 'SCAFFOLDING';

  return (
    <div className={`rounded-2xl border p-4 transition-all ${borderClass}`}>
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-mono text-xs text-[#A1A1A6]">
            #{String(step.index + 1).padStart(2, '0')}
          </span>
          <span className="font-mono text-[13px] font-semibold text-white truncate">
            {step.programName}::{step.instructionName}
          </span>
        </div>
        <span
          className={`font-mono text-[10px] uppercase tracking-wider px-2.5 py-0.5 rounded-full border shrink-0 ${tagClass}`}
        >
          {tagLabel}
        </span>
      </div>

      <p className="font-sans text-[13px] text-[#D1D1D6] leading-relaxed break-words">
        {step.summary}
      </p>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-[#A1A1A6]">
        <span title={step.programAddress}>
          {truncateAddress(step.programAddress, 8, 6)}
        </span>
        {step.valueDelta && (
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border ${
              step.valueDelta.direction === 'in'
                ? 'border-emerald-400/35 text-emerald-300 bg-emerald-500/10'
                : step.valueDelta.direction === 'authority'
                  ? 'border-red-400/45 text-red-300 bg-red-500/15'
                  : 'border-amber-400/35 text-amber-300 bg-amber-500/10'
            }`}
          >
            {step.valueDelta.direction === 'in' ? (
              <ArrowDownRight className="w-3.5 h-3.5" />
            ) : (
              <ArrowUpRight className="w-3.5 h-3.5" />
            )}
            {step.valueDelta.amountText}
          </span>
        )}
      </div>

      {step.flaggedRisk && (
        <div className="mt-3 rounded-xl px-3.5 py-2.5 border border-red-400/45 bg-red-500/15 font-sans text-xs text-red-100 flex items-start gap-2">
          <AlertOctagon className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          <span>{step.flaggedRisk}</span>
        </div>
      )}
    </div>
  );
}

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

  const statusPalette = report
    ? getStatusPalette(report.status)
    : getStatusPalette('UNVERIFIABLE');

  const isRiskDetected = report?.status === 'RISK_DETECTED';

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header & Risk Fixture Toggle */}
      <section className="liquid-glass rounded-[28px] p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.12em] text-sky-400">
              <GitMerge className="w-4 h-4" />
              sRFC 41 Meta-Intents · Value-Flow Reducer
            </div>
            <h1 className="font-display font-bold text-2xl sm:text-3xl text-white tracking-[-0.025em]">
              5-to-1 Instruction Collapse &amp; Leakage Audit
            </h1>
            <p className="text-sm text-[#D1D1D6] max-w-2xl">
              Strips ComputeBudget &amp; ATA scaffolding to collapse a 5-instruction Solana transaction into
              1 auditable net intent — halting immediately if an unplanned approval or drain appears.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            {malicious && (
              <div className="inline-flex p-1 rounded-full bg-black/50 border border-red-400/35">
                {(['approve', 'transfer'] as const).map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => setRiskKind(kind)}
                    className={`px-3.5 py-1.5 rounded-full font-sans text-xs font-medium cursor-pointer transition-colors ${
                      riskKind === kind
                        ? 'bg-red-500/20 text-red-200 border border-red-400/40'
                        : 'text-[#A1A1A6] hover:text-white border border-transparent'
                    }`}
                  >
                    {kind === 'approve' ? 'Unplanned Approve' : 'Unplanned Transfer'}
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => setMalicious((v) => !v)}
              aria-pressed={malicious}
              className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full border font-sans text-sm font-semibold transition-all cursor-pointer ${
                malicious
                  ? 'border-red-400 bg-red-500/20 text-red-200'
                  : 'liquid-btn-secondary hover:border-red-400/50 hover:text-red-300'
              }`}
            >
              <ShieldAlert className="w-4 h-4" />
              {malicious
                ? 'Risk Fixture Active (Clear)'
                : 'Inject Hidden Risk Fixture'}
            </button>
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-2xl border border-red-400/50 bg-red-500/10 p-4 font-sans text-sm text-red-200">
          {error}
        </div>
      )}

      {/* Main 3-Stage Architectural Flow Diagram */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* STAGE 1: RAW SOLANA INSTRUCTION STACK */}
        <div className="lg:col-span-5 liquid-glass-studio rounded-[28px] flex flex-col overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.08] bg-white/[0.02]">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-sky-300" />
              <span className="font-display font-semibold text-base text-white">
                Raw Instruction Stack ({report?.rawInstructionCount ?? 5})
              </span>
            </div>
            <span className="font-mono text-xs text-[#A1A1A6]">INPUT TX</span>
          </div>

          <div className="p-4 space-y-3 flex-1">
            {loading && !report ? (
              <div className="flex items-center justify-center py-12 font-sans text-sm text-[#A1A1A6] gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                Evaluating live sRFC 41 pipeline…
              </div>
            ) : (
              report?.steps.map((step) => <StepCard key={step.index} step={step} />)
            )}
          </div>
        </div>

        {/* STAGE 2: REDUCTION PIPELINE CONDUIT */}
        <div className="lg:col-span-2 flex flex-col justify-center">
          <div className="liquid-glass-studio rounded-[26px] p-4 space-y-2.5">
            <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#A1A1A6] text-center mb-1">
              Reducer Pipeline
            </div>

            {[
              { code: '01', label: 'Classify IXs' },
              { code: '02', label: 'Strip Scaffolding' },
              { code: '03', label: 'Merge Flows' },
              {
                code: '04',
                label: isRiskDetected ? 'RISK HALT' : 'Leakage Audit',
                danger: isRiskDetected,
              },
            ].map((stage) => (
              <div
                key={stage.code}
                className={`rounded-xl border px-3 py-2.5 font-sans text-xs font-medium flex items-center justify-between gap-2 ${
                  stage.danger
                    ? 'border-red-400/60 bg-red-500/15 text-red-200'
                    : 'border-white/[0.08] bg-black/40 text-[#E5E5EA]'
                }`}
              >
                <span className="font-mono text-[11px] text-[#A1A1A6]">{stage.code}</span>
                <span className="truncate">{stage.label}</span>
              </div>
            ))}

            {/* Animated Signal Conduit SVG */}
            <div className="hidden lg:flex items-center justify-center pt-1.5">
              <svg
                width="100%"
                height="24"
                viewBox="0 0 120 24"
                fill="none"
                aria-hidden="true"
              >
                <line
                  x1="0"
                  y1="12"
                  x2="110"
                  y2="12"
                  stroke={isRiskDetected ? '#F87171' : '#34D399'}
                  strokeWidth="2"
                  className="animate-conduit"
                />
                <polygon
                  points="110,7 120,12 110,17"
                  fill={isRiskDetected ? '#F87171' : '#34D399'}
                />
              </svg>
            </div>
            <div className="flex lg:hidden items-center justify-center text-[#A1A1A6]">
              <ArrowRight className="w-5 h-5 rotate-90" />
            </div>
          </div>
        </div>

        {/* STAGE 3: COLLAPSED NET USER INTENT & RISK AUDIT */}
        <div
          className={`lg:col-span-5 liquid-glass rounded-[28px] flex flex-col overflow-hidden ${
            isRiskDetected ? 'border-red-400/65' : 'border-emerald-400/35'
          }`}
        >
          <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.08] bg-white/[0.02]">
            <div className="flex items-center gap-2">
              {isRiskDetected ? (
                <ShieldAlert className="w-4 h-4 text-red-400" />
              ) : (
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
              )}
              <span className="font-display font-semibold text-base text-white">
                Collapsed Intent ({report?.rawInstructionCount ?? 5} →{' '}
                {report?.collapsedIntentCount ?? 1})
              </span>
            </div>
            <span
              className={`font-mono text-[11px] uppercase px-2.5 py-0.5 rounded-full border ${statusPalette.bg} ${statusPalette.text} ${statusPalette.border}`}
            >
              {report?.status ?? 'LOADING'}
            </span>
          </div>

          <div className="p-5 sm:p-6 space-y-5 flex-1 flex flex-col justify-between">
            {report ? (
              <>
                <div className="space-y-5">
                  {/* Single Human-Readable Collapsed Intent */}
                  <div className="rounded-2xl liquid-well p-5">
                    <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#A1A1A6] mb-2">
                      Net User-Visible Intent
                    </div>
                    <p className="font-display font-semibold text-xl text-white leading-snug [overflow-wrap:anywhere]">
                      {report.collapsedSentence}
                    </p>
                  </div>

                  {/* Net Value Flows */}
                  <div>
                    <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#A1A1A6] mb-2.5">
                      Net Asset Deltas
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {report.netFlows.map((nf, idx) => (
                        <div
                          key={`${nf.asset}-${idx}`}
                          className={`rounded-2xl border p-4 font-mono ${
                            nf.direction === 'in'
                              ? 'border-emerald-400/35 bg-emerald-500/[0.09]'
                              : 'border-white/12 bg-black/40'
                          }`}
                        >
                          <div className="text-[11px] uppercase tracking-wider text-[#A1A1A6]">
                            {nf.direction === 'in' ? 'Receive (Min)' : 'Spend (Exact)'}
                          </div>
                          <div
                            className={`text-lg font-bold mt-1 ${
                              nf.direction === 'in' ? 'text-emerald-300' : 'text-white'
                            }`}
                          >
                            {nf.direction === 'in' ? '+' : '-'}
                            {nf.amountText}
                            {nf.amountText.includes(nf.asset) ? '' : ` ${nf.asset}`}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Hidden Risks Alarm Panel */}
                  {report.hiddenRisks.length > 0 ? (
                    <div className="rounded-2xl border border-red-400/60 bg-red-500/[0.12] p-4.5 space-y-2.5">
                      <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-red-300">
                        <AlertOctagon className="w-4 h-4 shrink-0" />
                        Unplanned Risk Leakage ({report.hiddenRisks.length})
                      </div>
                      <ul className="space-y-2 font-sans text-sm text-red-100">
                        {report.hiddenRisks.map((risk, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="text-red-400 shrink-0">▸</span>
                            <span className="break-words">{risk}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-emerald-400/35 bg-emerald-500/[0.08] p-4 font-sans text-sm text-emerald-100 flex items-center gap-2.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>
                        All {report.rawInstructionCount} instructions match the expected flow.
                      </span>
                    </div>
                  )}
                </div>

                <div className="pt-3.5 border-t border-white/[0.08] flex items-center justify-between font-mono text-xs text-[#A1A1A6]">
                  <span className="flex items-center gap-1.5">
                    <Terminal className="w-3.5 h-3.5" />
                    {report.scenarioName}
                  </span>
                  <span>Local Fixture</span>
                </div>
              </>
            ) : (
              <div className="py-10 font-sans text-sm text-[#A1A1A6] text-center">
                Awaiting live sRFC 41 flow report…
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
