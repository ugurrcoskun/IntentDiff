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
    ? 'border-red-400/65 bg-red-500/[0.1] animate-blindspot'
    : isValue
      ? 'border-emerald-400/40 bg-emerald-500/[0.06]'
      : 'border-white/[0.08] bg-black/35 opacity-85';

  const tagClass = isRisk
    ? 'border-red-400/50 bg-red-500/15 text-red-300'
    : isValue
      ? 'border-emerald-400/40 bg-emerald-500/12 text-emerald-300'
      : 'border-white/10 bg-white/[0.04] text-[#94A3B8]';

  const tagLabel = isRisk
    ? 'HIDDEN RISK'
    : isValue
      ? 'VALUE FLOW'
      : 'SCAFFOLDING';

  return (
    <div className={`rounded-2xl border p-3.5 transition-all ${borderClass}`}>
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-mono text-[10px] text-[#64748B]">
            IX #{String(step.index + 1).padStart(2, '0')}
          </span>
          <span className="font-mono text-xs font-semibold text-white truncate">
            {step.programName}::{step.instructionName}
          </span>
        </div>
        <span
          className={`font-mono text-[9px] uppercase tracking-wider px-2 py-0.5 rounded-full border shrink-0 ${tagClass}`}
        >
          {tagLabel}
        </span>
      </div>

      <p className="font-mono text-[11px] text-[#CBD5E1] leading-snug break-words">
        {step.summary}
      </p>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-[#64748B]">
        <span title={step.programAddress}>
          {truncateAddress(step.programAddress, 8, 6)}
        </span>
        {step.valueDelta && (
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border ${
              step.valueDelta.direction === 'in'
                ? 'border-emerald-400/35 text-emerald-300 bg-emerald-500/10'
                : step.valueDelta.direction === 'authority'
                  ? 'border-red-400/45 text-red-300 bg-red-500/15'
                  : 'border-amber-400/35 text-amber-300 bg-amber-500/10'
            }`}
          >
            {step.valueDelta.direction === 'in' ? (
              <ArrowDownRight className="w-3 h-3" />
            ) : (
              <ArrowUpRight className="w-3 h-3" />
            )}
            {step.valueDelta.amountText}
          </span>
        )}
      </div>

      {step.flaggedRisk && (
        <div className="mt-2.5 rounded-xl px-3 py-2 border border-red-400/45 bg-red-500/15 font-mono text-[10px] text-red-200 flex items-start gap-2">
          <AlertOctagon className="w-3.5 h-3.5 text-red-400 shrink-0 mt-0.5" />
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
    <div className="space-y-6">
      {/* Header & Inert Local Risk Fixture Toggle */}
      <section className="liquid-glass rounded-[28px] p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-sky-400">
              <GitMerge className="w-3.5 h-3.5" />
              sRFC 41 META-INTENTS · MULTI-INSTRUCTION VALUE-FLOW REDUCER
            </div>
            <h2 className="font-display font-bold text-2xl text-white tracking-[-0.02em]">
              5-to-1 Instruction Collapse &amp; Hidden Leakage Audit
            </h2>
            <p className="text-xs sm:text-sm text-[#94A3B8] max-w-2xl">
              Strips ComputeBudget &amp; ATA scaffolding to collapse a 5-instruction Solana transaction into
              1 auditable net intent — halting immediately if an unplanned approval or drain is detected.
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
                    className={`px-3 py-1 rounded-full font-mono text-[11px] cursor-pointer transition-colors ${
                      riskKind === kind
                        ? 'bg-red-500/20 text-red-200 border border-red-400/40'
                        : 'text-[#94A3B8] hover:text-white border border-transparent'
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
              className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full border font-sans text-xs font-semibold transition-all cursor-pointer ${
                malicious
                  ? 'border-red-400 bg-red-500/20 text-red-200'
                  : 'liquid-btn-secondary hover:border-red-400/50 hover:text-red-300'
              }`}
            >
              <ShieldAlert className="w-4 h-4" />
              {malicious
                ? 'Risk Fixture Active (Clear)'
                : 'Inject Local Risk Fixture'}
            </button>
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-2xl border border-red-400/50 bg-red-500/10 p-4 font-mono text-xs text-red-200">
          {error}
        </div>
      )}

      {/* Main 3-Stage Architectural Flow Diagram */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* STAGE 1: RAW SOLANA INSTRUCTION STACK */}
        <div className="lg:col-span-5 liquid-glass-studio rounded-[26px] flex flex-col overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.08] bg-white/[0.02]">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-sky-300" />
              <span className="font-display font-semibold text-sm text-white">
                Raw Instruction Stack ({report?.rawInstructionCount ?? 5})
              </span>
            </div>
            <span className="font-mono text-[10px] text-[#64748B]">INPUT TX</span>
          </div>

          <div className="p-4 space-y-2.5 flex-1">
            {loading && !report ? (
              <div className="flex items-center justify-center py-12 font-mono text-xs text-[#94A3B8] gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                Evaluating live sRFC 41 pipeline…
              </div>
            ) : (
              report?.steps.map((step) => <StepCard key={step.index} step={step} />)
            )}
          </div>
        </div>

        {/* STAGE 2: TRANSPARENT REDUCTION PIPELINE CONDUIT */}
        <div className="lg:col-span-2 flex flex-col justify-center">
          <div className="liquid-glass-studio rounded-[24px] p-4 space-y-2.5">
            <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#64748B] text-center mb-1">
              REDUCER PIPELINE
            </div>

            {[
              { code: '01', label: 'Classify IXs' },
              { code: '02', label: 'Strip Scaffolding' },
              { code: '03', label: 'Merge Value Flows' },
              {
                code: '04',
                label: isRiskDetected ? 'RISK HALT' : 'Leakage Audit',
                danger: isRiskDetected,
              },
            ].map((stage) => (
              <div
                key={stage.code}
                className={`rounded-xl border px-3 py-2 font-mono text-[11px] flex items-center justify-between gap-2 ${
                  stage.danger
                    ? 'border-red-400/60 bg-red-500/15 text-red-200'
                    : 'border-white/[0.08] bg-black/40 text-[#CBD5E1]'
                }`}
              >
                <span className="text-[10px] text-[#64748B]">{stage.code}</span>
                <span className="truncate">{stage.label}</span>
              </div>
            ))}

            {/* Animated Signal Conduit SVG */}
            <div className="hidden lg:flex items-center justify-center pt-1">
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
                  strokeWidth="1.75"
                  className="animate-conduit"
                />
                <polygon
                  points="110,7 120,12 110,17"
                  fill={isRiskDetected ? '#F87171' : '#34D399'}
                />
              </svg>
            </div>
            <div className="flex lg:hidden items-center justify-center text-[#64748B]">
              <ArrowRight className="w-4 h-4 rotate-90" />
            </div>
          </div>
        </div>

        {/* STAGE 3: COLLAPSED NET USER INTENT & RISK AUDIT */}
        <div
          className={`lg:col-span-5 liquid-glass rounded-[26px] flex flex-col overflow-hidden ${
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
              <span className="font-display font-semibold text-sm text-white">
                Collapsed Net Intent ({report?.rawInstructionCount ?? 5} →{' '}
                {report?.collapsedIntentCount ?? 1})
              </span>
            </div>
            <span
              className={`font-mono text-[10px] uppercase px-2.5 py-0.5 rounded-full border ${statusPalette.bg} ${statusPalette.text} ${statusPalette.border}`}
            >
              {report?.status ?? 'LOADING'}
            </span>
          </div>

          <div className="p-5 space-y-5 flex-1 flex flex-col justify-between">
            {report ? (
              <>
                <div className="space-y-4">
                  {/* Single Human-Readable Collapsed Intent */}
                  <div className="rounded-2xl liquid-well p-4.5">
                    <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#64748B] mb-1.5">
                      NET USER-VISIBLE INTENT
                    </div>
                    <p className="font-display font-semibold text-lg text-white leading-snug [overflow-wrap:anywhere]">
                      {report.collapsedSentence}
                    </p>
                  </div>

                  {/* Net Value Flows */}
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#64748B] mb-2">
                      NET ASSET DELTAS
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {report.netFlows.map((nf, idx) => (
                        <div
                          key={`${nf.asset}-${idx}`}
                          className={`rounded-2xl border p-3.5 font-mono ${
                            nf.direction === 'in'
                              ? 'border-emerald-400/35 bg-emerald-500/[0.08]'
                              : 'border-white/10 bg-black/40'
                          }`}
                        >
                          <div className="text-[10px] uppercase tracking-wider text-[#64748B]">
                            {nf.direction === 'in' ? 'RECEIVE (MIN)' : 'SPEND (EXACT)'}
                          </div>
                          <div
                            className={`text-sm font-semibold mt-1 ${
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
                    <div className="rounded-2xl border border-red-400/60 bg-red-500/[0.12] p-4 space-y-2">
                      <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-red-300">
                        <AlertOctagon className="w-4 h-4 shrink-0" />
                        UNPLANNED RISK LEAKAGE DETECTED ({report.hiddenRisks.length})
                      </div>
                      <ul className="space-y-1.5 font-mono text-[11px] text-red-100">
                        {report.hiddenRisks.map((risk, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="text-red-400 shrink-0">▸</span>
                            <span className="break-words">{risk}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-emerald-400/35 bg-emerald-500/[0.08] p-3.5 font-mono text-xs text-emerald-200 flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>
                        All {report.rawInstructionCount} instructions match the expected flow.
                      </span>
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-white/[0.08] flex items-center justify-between font-mono text-[10px] text-[#64748B]">
                  <span className="flex items-center gap-1.5">
                    <Terminal className="w-3 h-3" />
                    SCENARIO: {report.scenarioName}
                  </span>
                  <span>INERT LOCAL FIXTURE</span>
                </div>
              </>
            ) : (
              <div className="py-10 font-mono text-xs text-[#94A3B8] text-center">
                Awaiting live sRFC 41 flow report…
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
