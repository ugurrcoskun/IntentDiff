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
    ? 'border-[#EF4444]/80 bg-[#EF4444]/[0.08] animate-blindspot'
    : isValue
      ? 'border-[#22C55E]/50 bg-[#22C55E]/[0.06]'
      : 'border-[#202630] bg-[#0B0E13] opacity-85';

  const tagClass = isRisk
    ? 'border-[#EF4444]/60 bg-[#EF4444]/15 text-[#EF4444]'
    : isValue
      ? 'border-[#22C55E]/40 bg-[#22C55E]/10 text-[#22C55E]'
      : 'border-[#2A3340] bg-[#12161E] text-[#8792A1]';

  const tagLabel = isRisk
    ? 'HIDDEN RISK'
    : isValue
      ? 'VALUE FLOW'
      : 'SCAFFOLDING';

  return (
    <div className={`border p-3 transition-all ${borderClass}`}>
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-mono text-[10px] text-[#8792A1]">
            IX #{String(step.index + 1).padStart(2, '0')}
          </span>
          <span className="font-mono text-xs font-semibold text-[#F3F4F0] truncate">
            {step.programName}::{step.instructionName}
          </span>
        </div>
        <span
          className={`font-mono text-[9px] uppercase tracking-wider px-1.5 py-0.5 border shrink-0 ${tagClass}`}
        >
          {tagLabel}
        </span>
      </div>

      <p className="font-mono text-[11px] text-[#C8CFD8] leading-snug break-words">
        {step.summary}
      </p>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-[#8792A1]">
        <span title={step.programAddress}>
          {truncateAddress(step.programAddress, 8, 6)}
        </span>
        {step.valueDelta && (
          <span
            className={`inline-flex items-center gap-1 px-1.5 py-0.5 border ${
              step.valueDelta.direction === 'in'
                ? 'border-[#22C55E]/40 text-[#22C55E] bg-[#22C55E]/10'
                : step.valueDelta.direction === 'authority'
                  ? 'border-[#EF4444]/50 text-[#EF4444] bg-[#EF4444]/15'
                  : 'border-[#F59E0B]/40 text-[#F59E0B] bg-[#F59E0B]/10'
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
        <div className="mt-2 px-2.5 py-1.5 border border-[#EF4444]/50 bg-[#EF4444]/15 font-mono text-[10px] text-[#EF4444] flex items-start gap-1.5">
          <AlertOctagon className="w-3.5 h-3.5 shrink-0 mt-0.5" />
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
    <div className="space-y-5 animate-reveal">
      {/* Header & Inert Local Risk Fixture Toggle */}
      <section className="border border-[#202630] bg-[#0E1116] p-4 sm:p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[#8792A1]">
              <GitMerge className="w-3.5 h-3.5 text-[#22C55E]" />
              sRFC 41 META-INTENTS // MULTI-INSTRUCTION VALUE-FLOW REDUCER
            </div>
            <h2 className="font-display font-bold text-lg sm:text-xl text-[#F3F4F0]">
              5-to-1 Instruction Collapse &amp; Hidden Leakage Audit
            </h2>
            <p className="text-xs text-[#9AA3AF] max-w-2xl">
              Strips ComputeBudget &amp; ATA scaffolding to collapse a 5-instruction Solana transaction into
              1 auditable net intent — and halts immediately if an unplanned approval or transfer fixture is present.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            {malicious && (
              <div className="inline-flex border border-[#EF4444]/40 bg-[#090B0E]">
                <button
                  type="button"
                  onClick={() => setRiskKind('approve')}
                  className={`px-2.5 py-1.5 font-mono text-[11px] cursor-pointer ${
                    riskKind === 'approve'
                      ? 'bg-[#EF4444]/20 text-[#EF4444]'
                      : 'text-[#9AA3AF] hover:text-[#F3F4F0]'
                  }`}
                >
                  Unplanned Approve
                </button>
                <button
                  type="button"
                  onClick={() => setRiskKind('transfer')}
                  className={`px-2.5 py-1.5 font-mono text-[11px] cursor-pointer ${
                    riskKind === 'transfer'
                      ? 'bg-[#EF4444]/20 text-[#EF4444]'
                      : 'text-[#9AA3AF] hover:text-[#F3F4F0]'
                  }`}
                >
                  Unplanned Transfer
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMalicious((v) => !v)}
              aria-pressed={malicious}
              className={`inline-flex items-center justify-center gap-2 px-3.5 py-2 border font-mono text-xs uppercase tracking-wider transition-all cursor-pointer ${
                malicious
                  ? 'border-[#EF4444] bg-[#EF4444]/15 text-[#EF4444]'
                  : 'border-[#2E3744] bg-[#131820] text-[#F3F4F0] hover:border-[#EF4444]/60 hover:text-[#EF4444]'
              }`}
            >
              <ShieldAlert className="w-4 h-4" />
              {malicious
                ? 'Risk Fixture Active (Click to Clear)'
                : 'Inject Local Risk Fixture'}
            </button>
          </div>
        </div>
      </section>

      {error && (
        <div className="border border-[#EF4444]/60 bg-[#EF4444]/10 p-4 font-mono text-xs text-[#EF4444]">
          {error}
        </div>
      )}

      {/* Main 3-Stage Architectural Flow Diagram */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* STAGE 1: RAW SOLANA INSTRUCTION STACK */}
        <div className="lg:col-span-5 border border-[#202630] bg-[#0E1116] flex flex-col">
          <div className="flex items-center justify-between px-4 py-3 border-b border-[#202630] bg-[#11151C]">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#9AA3AF]" />
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F3F4F0]">
                RAW INSTRUCTION STACK ({report?.rawInstructionCount ?? 5})
              </span>
            </div>
            <span className="font-mono text-[10px] text-[#8792A1]">INPUT TX</span>
          </div>

          <div className="p-3.5 space-y-2.5 flex-1">
            {loading && !report ? (
              <div className="flex items-center justify-center py-12 font-mono text-xs text-[#9AA3AF] gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                Evaluating live sRFC 41 pipeline...
              </div>
            ) : (
              report?.steps.map((step) => <StepCard key={step.index} step={step} />)
            )}
          </div>
        </div>

        {/* STAGE 2: TRANSPARENT REDUCTION PIPELINE CONDUIT */}
        <div className="lg:col-span-2 flex flex-col justify-center">
          <div className="border border-[#202630] bg-[#0B0E13] p-3.5 space-y-3">
            <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#8792A1] text-center">
              REDUCER PIPELINE
            </div>

            {[
              { code: '01', label: 'Classify IXs', active: true },
              { code: '02', label: 'Strip Scaffolding', active: true },
              { code: '03', label: 'Merge Value Flows', active: true },
              {
                code: '04',
                label: isRiskDetected ? 'RISK HALT' : 'Leakage Audit',
                danger: isRiskDetected,
                active: true,
              },
            ].map((stage) => (
              <div
                key={stage.code}
                className={`border px-2.5 py-2 font-mono text-[11px] flex items-center justify-between gap-2 ${
                  stage.danger
                    ? 'border-[#EF4444]/70 bg-[#EF4444]/15 text-[#EF4444]'
                    : 'border-[#202630] bg-[#0E1116] text-[#D7DCE2]'
                }`}
              >
                <span className="text-[10px] text-[#8792A1]">{stage.code}</span>
                <span className="truncate">{stage.label}</span>
              </div>
            ))}

            {/* Animated Signal Conduit SVG */}
            <div className="hidden lg:flex items-center justify-center py-1">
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
                  stroke={isRiskDetected ? '#EF4444' : '#22C55E'}
                  strokeWidth="1.5"
                  className="animate-conduit"
                />
                <polygon
                  points="110,7 120,12 110,17"
                  fill={isRiskDetected ? '#EF4444' : '#22C55E'}
                />
              </svg>
            </div>
            <div className="flex lg:hidden items-center justify-center text-[#8792A1]">
              <ArrowRight className="w-4 h-4 rotate-90" />
            </div>
          </div>
        </div>

        {/* STAGE 3: COLLAPSED NET USER INTENT & RISK AUDIT */}
        <div
          className={`lg:col-span-5 border bg-[#0E1116] flex flex-col ${
            isRiskDetected ? 'border-[#EF4444]/75' : 'border-[#22C55E]/40'
          }`}
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-[#202630] bg-[#11151C]">
            <div className="flex items-center gap-2">
              {isRiskDetected ? (
                <ShieldAlert className="w-4 h-4 text-[#EF4444]" />
              ) : (
                <ShieldCheck className="w-4 h-4 text-[#22C55E]" />
              )}
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F3F4F0]">
                COLLAPSED NET INTENT ({report?.rawInstructionCount ?? 5} →{' '}
                {report?.collapsedIntentCount ?? 1})
              </span>
            </div>
            <span
              className={`font-mono text-[10px] uppercase px-2 py-0.5 border ${statusPalette.bg} ${statusPalette.text} ${statusPalette.border}`}
            >
              {report?.status ?? 'LOADING'}
            </span>
          </div>

          <div className="p-4 sm:p-5 space-y-4 flex-1 flex flex-col justify-between">
            {report ? (
              <>
                <div className="space-y-4">
                  {/* Single Human-Readable Collapsed Intent */}
                  <div className="reticle-box border border-[#222934] bg-[#080A0D] p-4">
                    <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#8792A1] mb-1.5">
                      NET USER-VISIBLE INTENT
                    </div>
                    <p className="font-display font-bold text-base sm:text-lg text-[#F3F4F0] leading-snug [overflow-wrap:anywhere]">
                      {report.collapsedSentence}
                    </p>
                  </div>

                  {/* Net Value Flows */}
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#8792A1] mb-2">
                      NET ASSET DELTAS
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {report.netFlows.map((nf, idx) => (
                        <div
                          key={`${nf.asset}-${idx}`}
                          className={`border p-3 font-mono ${
                            nf.direction === 'in'
                              ? 'border-[#22C55E]/40 bg-[#22C55E]/[0.06]'
                              : 'border-[#2E3744] bg-[#0B0E13]'
                          }`}
                        >
                          <div className="text-[10px] uppercase tracking-wider text-[#8792A1]">
                            {nf.direction === 'in' ? 'RECEIVE (MIN)' : 'SPEND (EXACT)'}
                          </div>
                          <div
                            className={`text-sm font-semibold mt-1 ${
                              nf.direction === 'in' ? 'text-[#22C55E]' : 'text-[#F3F4F0]'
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
                    <div className="border border-[#EF4444]/75 bg-[#EF4444]/[0.1] p-4 space-y-2">
                      <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-[#EF4444]">
                        <AlertOctagon className="w-4 h-4 shrink-0" />
                        UNPLANNED RISK LEAKAGE DETECTED ({report.hiddenRisks.length})
                      </div>
                      <ul className="space-y-1.5 font-mono text-[11px] text-[#F3F4F0]">
                        {report.hiddenRisks.map((risk, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="text-[#EF4444] shrink-0">▸</span>
                            <span className="break-words">{risk}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <div className="border border-[#22C55E]/35 bg-[#22C55E]/[0.06] p-3.5 font-mono text-xs text-[#22C55E] flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 shrink-0" />
                      <span>
                        All {report.rawInstructionCount} instructions match the expected demo flow.
                      </span>
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-[#1D242E] flex items-center justify-between font-mono text-[10px] text-[#8792A1]">
                  <span className="flex items-center gap-1.5">
                    <Terminal className="w-3 h-3" />
                    SCENARIO: {report.scenarioName}
                  </span>
                  <span>INERT LOCAL FIXTURE</span>
                </div>
              </>
            ) : (
              <div className="py-10 font-mono text-xs text-[#9AA3AF] text-center">
                Awaiting live sRFC 41 flow report...
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
