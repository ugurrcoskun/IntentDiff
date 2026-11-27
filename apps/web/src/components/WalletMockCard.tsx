'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertOctagon,
  AlertTriangle,
  Check,
  Cpu,
  Lock,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { CheckStatus, PreviewSummary } from '@/lib/types';
import { getStatusPalette, truncateAddress } from '@/lib/format';

interface WalletMockCardProps {
  preview: PreviewSummary | null;
  status: CheckStatus;
  errorMessage?: string;
  deviceLabel?: string;
  variant?: 'primary' | 'baseline' | 'mutated';
  blindSpotAlert?: boolean;
  frozenNotice?: boolean;
  compact?: boolean;
}

export function WalletMockCard({
  preview,
  status,
  errorMessage,
  deviceLabel = 'SECURE ELEMENT · sRFC-39',
  variant = 'primary',
  blindSpotAlert = false,
  frozenNotice = false,
  compact = false,
}: WalletMockCardProps) {
  const [decision, setDecision] = useState<'idle' | 'signed' | 'rejected'>('idle');
  const palette = getStatusPalette(blindSpotAlert ? 'FAIL' : status);

  const borderTone = blindSpotAlert
    ? 'border-red-400/70 animate-blindspot'
    : variant === 'mutated' && status === 'PASS'
      ? 'border-emerald-400/45'
      : 'border-white/14';

  const statusLedColor = blindSpotAlert
    ? 'bg-red-400 shadow-[0_0_10px_rgba(248,113,113,0.9)]'
    : status === 'PASS'
      ? 'bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.9)]'
      : status === 'UNVERIFIABLE'
        ? 'bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.9)]'
        : 'bg-red-400 shadow-[0_0_10px_rgba(248,113,113,0.9)]';

  return (
    <div
      className={`relative liquid-glass rounded-[28px] border ${borderTone} transition-all duration-300 flex flex-col justify-between overflow-hidden`}
    >
      {/* Tactile Metallic Side Hardware Buttons */}
      <div
        aria-hidden="true"
        className="absolute right-0 top-12 w-[3px] h-8 rounded-l-full bg-white/25"
      />
      <div
        aria-hidden="true"
        className="absolute right-0 top-24 w-[3px] h-8 rounded-l-full bg-white/20"
      />

      {/* Titanium Liquid Glass Top Bezel */}
      <div className="flex items-center justify-between gap-2 px-4.5 py-3.5 border-b border-white/10 bg-white/[0.03]">
        <div className="flex items-center gap-2 min-w-0">
          <Cpu className="w-4 h-4 text-sky-300/85 shrink-0" />
          <span className="font-mono text-[11px] tracking-[0.1em] uppercase text-[#CBD5E1] truncate">
            {deviceLabel}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {frozenNotice && (
            <span className="font-mono text-[10px] uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-red-500/15 text-red-300 border border-red-400/40">
              SCREEN FROZEN
            </span>
          )}
          <span className={`w-2.5 h-2.5 rounded-full ${statusLedColor}`} />
        </div>
      </div>

      {/* Recessed OLED Clear Signing Viewport */}
      <div
        className={`relative hardware-scanlines bg-[#04060A]/92 ${compact ? 'p-4' : 'p-5'} flex-1 flex flex-col gap-4`}
      >
        {/* Top Screen Header */}
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/[0.08]">
          <div className="flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-[#94A3B8]" />
            <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#94A3B8]">
              Review Transaction
            </span>
          </div>
          <span
            className={`font-mono text-[11px] uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${palette.bg} ${palette.text} ${palette.border}`}
          >
            {blindSpotAlert ? 'BLIND SPOT' : status}
          </span>
        </div>

        {/* Rendered Codama Output (Strictly Live) */}
        {preview ? (
          <>
            <div className="space-y-1.5">
              <div className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#94A3B8]">
                {preview.intent ?? 'Instruction Intent'}
              </div>
              <p
                className={`font-display font-semibold tracking-[-0.015em] text-white leading-snug break-words ${
                  compact ? 'text-[17px]' : 'text-[19px]'
                }`}
              >
                {preview.interpolatedIntent ??
                  preview.renderedText ??
                  'No interpolated intent rendered by Codama.'}
              </p>
            </div>

            {/* Structured On-Device Fields */}
            <div className="rounded-2xl liquid-well divide-y divide-white/[0.06] overflow-hidden">
              {preview.fields.length > 0 ? (
                preview.fields.map((field, idx) => {
                  const looksLikeAddress =
                    field.value.length >= 32 && !field.value.includes(' ');
                  return (
                    <div
                      key={`${field.label}-${idx}`}
                      className="flex items-baseline justify-between gap-3 px-4 py-3 text-xs"
                    >
                      <span className="font-sans text-xs font-medium text-[#94A3B8] shrink-0">
                        {field.label}
                      </span>
                      <span
                        title={field.value}
                        className="font-mono text-[13px] font-medium text-white text-right break-all"
                      >
                        {looksLikeAddress
                          ? truncateAddress(field.value, 8, 6)
                          : field.value}
                      </span>
                    </div>
                  );
                })
              ) : (
                <div className="px-4 py-3 font-mono text-xs text-amber-300">
                  No display fields emitted by Codama AST.
                </div>
              )}
            </div>

            {/* Collapsible Raw Codama Rendered Text */}
            {preview.renderedText && (
              <details className="rounded-xl border border-white/[0.08] bg-white/[0.02] group">
                <summary className="px-3.5 py-2.5 font-mono text-[11px] uppercase tracking-[0.1em] text-[#94A3B8] hover:text-white cursor-pointer list-none flex items-center justify-between">
                  <span>Raw Codama Output</span>
                  <span className="text-[11px] text-[#64748B] group-open:hidden">Show</span>
                  <span className="text-[11px] text-[#64748B] hidden group-open:inline">Hide</span>
                </summary>
                <div className="px-3.5 pb-3 pt-1.5 border-t border-white/[0.06] font-mono text-xs text-[#CBD5E1] whitespace-pre-wrap [overflow-wrap:anywhere] leading-relaxed">
                  {preview.renderedText}
                </div>
              </details>
            )}
          </>
        ) : (
          <div className="rounded-2xl flex flex-col items-start gap-2.5 py-5 px-4 border border-amber-400/35 bg-amber-500/[0.08]">
            <div className="flex items-center gap-2 text-amber-300">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span className="font-mono text-xs font-semibold uppercase tracking-wider">
                CLEAR SIGNING BLOCKED
              </span>
            </div>
            <p className="font-sans text-xs text-[#E2E8F0] leading-relaxed break-words">
              {errorMessage ??
                'No verified preview could be generated for this transaction message.'}
            </p>
          </div>
        )}

        {/* Blind Spot / Warning Callout */}
        {blindSpotAlert && (
          <div className="rounded-2xl flex items-start gap-2.5 px-4 py-3 bg-red-500/12 border border-red-400/45 text-red-100">
            <AlertOctagon className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <div className="font-sans text-xs leading-relaxed">
              <strong className="block font-mono text-[11px] uppercase tracking-wider text-red-300 mb-0.5">
                WYSIWYS VIOLATION
              </strong>
              User sees identical hardware prompt while critical signed bytes
              changed underneath.
            </div>
          </div>
        )}
      </div>

      {/* Interactive Tactile Liquid Glass Confirmation Bar */}
      <div className="px-4.5 py-3.5 border-t border-white/10 bg-black/40">
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setDecision(decision === 'rejected' ? 'idle' : 'rejected')}
            className={`flex items-center justify-center gap-1.5 py-2.5 px-3.5 rounded-full font-sans text-xs font-semibold border transition-all cursor-pointer ${
              decision === 'rejected'
                ? 'border-red-400/60 bg-red-500/18 text-red-200'
                : 'border-white/14 bg-white/[0.05] text-[#CBD5E1] hover:text-white hover:border-white/30'
            }`}
          >
            <X className="w-4 h-4" />
            Reject
          </button>
          <button
            type="button"
            onClick={() => setDecision(decision === 'signed' ? 'idle' : 'signed')}
            className={`flex items-center justify-center gap-1.5 py-2.5 px-3.5 rounded-full font-sans text-xs font-semibold border transition-all cursor-pointer ${
              decision === 'signed'
                ? blindSpotAlert || status !== 'PASS'
                  ? 'border-red-400 bg-red-500/20 text-red-200'
                  : 'border-emerald-400 bg-emerald-500/18 text-emerald-200'
                : 'border-white/22 bg-white/[0.1] text-white hover:border-white/40 hover:bg-white/[0.15]'
            }`}
          >
            <Check className="w-4 h-4" />
            Sign Mock
          </button>
        </div>

        <AnimatePresence>
          {decision !== 'idle' && (
            <motion.div
              initial={{ opacity: 0, height: 0, marginTop: 0 }}
              animate={{ opacity: 1, height: 'auto', marginTop: 10 }}
              exit={{ opacity: 0, height: 0, marginTop: 0 }}
              className="overflow-hidden"
            >
              <div
                className={`rounded-xl px-3.5 py-2.5 font-sans text-xs border flex items-center gap-2 ${
                  decision === 'rejected'
                    ? 'border-white/15 bg-white/[0.04] text-[#CBD5E1]'
                    : blindSpotAlert || status !== 'PASS'
                      ? 'border-red-400/50 bg-red-500/12 text-red-200'
                      : 'border-emerald-400/40 bg-emerald-500/12 text-emerald-200'
                }`}
              >
                {decision === 'rejected' ? (
                  <>
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>Mock signature aborted before broadcast.</span>
                  </>
                ) : blindSpotAlert || status !== 'PASS' ? (
                  <>
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    <span>
                      DANGER: User would have signed a compromised or drifted
                      transaction!
                    </span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>
                      Verified Clear Signing mock approved (simulation only).
                    </span>
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
