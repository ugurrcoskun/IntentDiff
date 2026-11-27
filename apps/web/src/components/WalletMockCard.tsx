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
      className={`relative liquid-glass rounded-[26px] border ${borderTone} transition-all duration-300 flex flex-col justify-between overflow-hidden`}
    >
      {/* Tactile Metallic Side Hardware Buttons */}
      <div
        aria-hidden="true"
        className="absolute right-0 top-12 w-[3px] h-7 rounded-l-full bg-white/25"
      />
      <div
        aria-hidden="true"
        className="absolute right-0 top-22 w-[3px] h-7 rounded-l-full bg-white/20"
      />

      {/* Titanium Liquid Glass Top Bezel */}
      <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-white/10 bg-white/[0.03]">
        <div className="flex items-center gap-2 min-w-0">
          <Cpu className="w-3.5 h-3.5 text-sky-300/80 shrink-0" />
          <span className="font-mono text-[10px] tracking-[0.12em] uppercase text-[#94A3B8] truncate">
            {deviceLabel}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {frozenNotice && (
            <span className="font-mono text-[9px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-red-500/15 text-red-300 border border-red-400/40">
              SCREEN FROZEN
            </span>
          )}
          <span className={`w-2 h-2 rounded-full ${statusLedColor}`} />
        </div>
      </div>

      {/* Recessed OLED Clear Signing Viewport */}
      <div
        className={`relative hardware-scanlines bg-[#04060A]/90 ${compact ? 'p-3.5' : 'p-4.5'} flex-1 flex flex-col gap-3.5`}
      >
        {/* Top Screen Header */}
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/[0.08]">
          <div className="flex items-center gap-1.5">
            <Lock className="w-3 h-3 text-[#64748B]" />
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#94A3B8]">
              REVIEW TRANSACTION
            </span>
          </div>
          <span
            className={`font-mono text-[10px] uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${palette.bg} ${palette.text} ${palette.border}`}
          >
            {blindSpotAlert ? 'BLIND SPOT' : status}
          </span>
        </div>

        {/* Rendered Codama Output (Strictly Live) */}
        {preview ? (
          <>
            <div className="space-y-1.5">
              <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#64748B]">
                {preview.intent ?? 'Instruction Intent'}
              </div>
              <p
                className={`font-display font-semibold tracking-[-0.01em] text-white leading-snug break-words ${
                  compact ? 'text-[15px]' : 'text-[17px]'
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
                      className="flex items-baseline justify-between gap-3 px-3.5 py-2.5 text-xs"
                    >
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[#64748B] shrink-0">
                        {field.label}
                      </span>
                      <span
                        title={field.value}
                        className="font-mono text-[12px] font-medium text-white text-right break-all"
                      >
                        {looksLikeAddress
                          ? truncateAddress(field.value, 8, 6)
                          : field.value}
                      </span>
                    </div>
                  );
                })
              ) : (
                <div className="px-3.5 py-3 font-mono text-[11px] text-amber-300">
                  No display fields emitted by Codama AST.
                </div>
              )}
            </div>

            {/* Collapsible Raw Codama Rendered Text */}
            {preview.renderedText && (
              <details className="rounded-xl border border-white/[0.08] bg-white/[0.02] group">
                <summary className="px-3 py-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[#64748B] hover:text-[#94A3B8] cursor-pointer list-none flex items-center justify-between">
                  <span>Raw Codama Output</span>
                  <span className="text-[9px] text-[#475569] group-open:hidden">Expand</span>
                  <span className="text-[9px] text-[#475569] hidden group-open:inline">Hide</span>
                </summary>
                <div className="px-3 pb-2.5 pt-1 border-t border-white/[0.06] font-mono text-[11px] text-[#CBD5E1] whitespace-pre-wrap [overflow-wrap:anywhere] leading-relaxed">
                  {preview.renderedText}
                </div>
              </details>
            )}
          </>
        ) : (
          <div className="rounded-2xl flex flex-col items-start gap-2 py-5 px-4 border border-amber-400/35 bg-amber-500/[0.07]">
            <div className="flex items-center gap-2 text-amber-300">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span className="font-mono text-xs font-semibold uppercase tracking-wider">
                CLEAR SIGNING BLOCKED
              </span>
            </div>
            <p className="font-mono text-[11px] text-[#CBD5E1] leading-relaxed break-words">
              {errorMessage ??
                'No verified preview could be generated for this transaction message.'}
            </p>
          </div>
        )}

        {/* Blind Spot / Warning Callout */}
        {blindSpotAlert && (
          <div className="rounded-2xl flex items-start gap-2.5 px-3.5 py-2.5 bg-red-500/12 border border-red-400/45 text-red-200">
            <AlertOctagon className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <div className="font-mono text-[11px] leading-snug">
              <strong className="block uppercase tracking-wider text-red-300">
                WYSIWYS VIOLATION
              </strong>
              User sees identical hardware prompt while critical signed bytes
              changed underneath.
            </div>
          </div>
        )}
      </div>

      {/* Interactive Tactile Liquid Glass Confirmation Bar */}
      <div className="px-4 py-3 border-t border-white/10 bg-black/40">
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setDecision(decision === 'rejected' ? 'idle' : 'rejected')}
            className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-full font-mono text-[11px] uppercase tracking-wider border transition-all cursor-pointer ${
              decision === 'rejected'
                ? 'border-red-400/60 bg-red-500/18 text-red-200'
                : 'border-white/14 bg-white/[0.05] text-[#94A3B8] hover:text-white hover:border-white/30'
            }`}
          >
            <X className="w-3.5 h-3.5" />
            Reject
          </button>
          <button
            type="button"
            onClick={() => setDecision(decision === 'signed' ? 'idle' : 'signed')}
            className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-full font-mono text-[11px] uppercase tracking-wider border transition-all cursor-pointer ${
              decision === 'signed'
                ? blindSpotAlert || status !== 'PASS'
                  ? 'border-red-400 bg-red-500/20 text-red-200'
                  : 'border-emerald-400 bg-emerald-500/18 text-emerald-200'
                : 'border-white/20 bg-white/[0.09] text-white hover:border-white/40 hover:bg-white/[0.14]'
            }`}
          >
            <Check className="w-3.5 h-3.5" />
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
                className={`rounded-xl px-3 py-2 font-mono text-[10px] border flex items-center gap-2 ${
                  decision === 'rejected'
                    ? 'border-white/15 bg-white/[0.04] text-[#94A3B8]'
                    : blindSpotAlert || status !== 'PASS'
                      ? 'border-red-400/50 bg-red-500/12 text-red-200'
                      : 'border-emerald-400/40 bg-emerald-500/12 text-emerald-200'
                }`}
              >
                {decision === 'rejected' ? (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>Mock signature aborted before broadcast.</span>
                  </>
                ) : blindSpotAlert || status !== 'PASS' ? (
                  <>
                    <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      DANGER: User would have signed a compromised or drifted
                      transaction!
                    </span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      Verified Clear Signing mock approved (simulation only — no
                      real key).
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
