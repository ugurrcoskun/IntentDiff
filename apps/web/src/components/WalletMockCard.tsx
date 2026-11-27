'use client';

import React, { useState } from 'react';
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
  deviceLabel = 'SECURE ELEMENT // sRFC-39 DISPLAY',
  variant = 'primary',
  blindSpotAlert = false,
  frozenNotice = false,
  compact = false,
}: WalletMockCardProps) {
  const [decision, setDecision] = useState<'idle' | 'signed' | 'rejected'>('idle');
  const palette = getStatusPalette(blindSpotAlert ? 'FAIL' : status);

  const borderTone = blindSpotAlert
    ? 'border-[#EF4444]/80 animate-blindspot'
    : variant === 'mutated' && status === 'PASS'
      ? 'border-[#22C55E]/50'
      : 'border-[#2A3340]';

  const statusLedColor = blindSpotAlert
    ? 'bg-[#EF4444]'
    : status === 'PASS'
      ? 'bg-[#22C55E]'
      : status === 'UNVERIFIABLE'
        ? 'bg-[#F59E0B]'
        : 'bg-[#EF4444]';

  return (
    <div
      className={`relative liquid-glass rounded-[22px] border ${borderTone} transition-all duration-200 flex flex-col justify-between overflow-hidden`}
    >
      {/* Tactile hardware side button indicators */}
      <div
        aria-hidden="true"
        className="absolute right-0 top-10 w-[3px] h-7 bg-[#2E3744]"
      />
      <div
        aria-hidden="true"
        className="absolute right-0 top-20 w-[3px] h-7 bg-[#2E3744]"
      />

      {/* Hardware Top Bezel */}
      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-[#202630] bg-[#0F1319]">
        <div className="flex items-center gap-2 min-w-0">
          <Cpu className="w-3.5 h-3.5 text-[#9AA3AF] shrink-0" />
          <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#9AA3AF] truncate">
            {deviceLabel}
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {frozenNotice && (
            <span className="font-mono text-[9px] uppercase tracking-wider px-1.5 py-0.5 bg-[#EF4444]/15 text-[#EF4444] border border-[#EF4444]/40">
              SCREEN FROZEN
            </span>
          )}
          <span className={`w-2 h-2 rounded-full ${statusLedColor}`} />
        </div>
      </div>

      {/* Recessed OLED / E-Ink Clear Signing Viewport */}
      <div
        className={`relative hardware-scanlines bg-[#07090C] ${compact ? 'p-3.5' : 'p-4'} flex-1 flex flex-col gap-3`}
      >
        {/* Top Screen Header */}
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#1A2029]">
          <div className="flex items-center gap-1.5">
            <Lock className="w-3 h-3 text-[#8792A1]" />
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#9AA3AF]">
              REVIEW TRANSACTION
            </span>
          </div>
          <span
            className={`font-mono text-[10px] uppercase tracking-wider px-1.5 py-0.5 border ${palette.bg} ${palette.text} ${palette.border}`}
          >
            {blindSpotAlert ? 'BLIND SPOT' : status}
          </span>
        </div>

        {/* Rendered Codama Output (Strictly Live — Never Hardcoded) */}
        {preview ? (
          <>
            <div className="space-y-1.5">
              <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#8792A1]">
                {preview.intent ?? 'Instruction Intent'}
              </div>
              <p
                className={`font-display font-semibold tracking-tight text-[#F3F4F0] leading-snug break-words ${
                  compact ? 'text-[14px]' : 'text-[16px]'
                }`}
              >
                {preview.interpolatedIntent ??
                  preview.renderedText ??
                  'No interpolated intent rendered by Codama.'}
              </p>
            </div>

            {/* Structured On-Device Fields */}
            <div className="border border-[#1E2530] bg-[#0B0E13] divide-y divide-[#1A2029]">
              {preview.fields.length > 0 ? (
                preview.fields.map((field, idx) => {
                  const looksLikeAddress =
                    field.value.length >= 32 && !field.value.includes(' ');
                  return (
                    <div
                      key={`${field.label}-${idx}`}
                      className="flex items-baseline justify-between gap-3 px-3 py-2 text-xs"
                    >
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[#8792A1] shrink-0">
                        {field.label}
                      </span>
                      <span
                        title={field.value}
                        className="font-mono text-[12px] font-medium text-[#F3F4F0] text-right break-all"
                      >
                        {looksLikeAddress
                          ? truncateAddress(field.value, 8, 6)
                          : field.value}
                      </span>
                    </div>
                  );
                })
              ) : (
                <div className="px-3 py-2.5 font-mono text-[11px] text-[#F59E0B]">
                  No display fields emitted by Codama AST.
                </div>
              )}
            </div>

            {/* Raw Codama Rendered Text */}
            {preview.renderedText && (
              <div className="px-2.5 py-2 border border-dashed border-[#232B36] bg-[#090B0E]">
                <div className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#8792A1] mb-1">
                  RENDERED TEXT PAYLOAD ({preview.engine})
                </div>
                <div className="font-mono text-[11px] text-[#C8CFD8] whitespace-pre-wrap [overflow-wrap:anywhere] leading-relaxed">
                  {preview.renderedText}
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="flex flex-col items-start gap-2 py-5 px-3 border border-[#F59E0B]/35 bg-[#F59E0B]/[0.06]">
            <div className="flex items-center gap-2 text-[#F59E0B]">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span className="font-mono text-xs font-semibold uppercase tracking-wider">
                CLEAR SIGNING BLOCKED
              </span>
            </div>
            <p className="font-mono text-[11px] text-[#D7DCE2] leading-relaxed break-words">
              {errorMessage ??
                'No verified preview could be generated for this transaction message.'}
            </p>
          </div>
        )}

        {/* Blind Spot / Warning Callout */}
        {blindSpotAlert && (
          <div className="flex items-start gap-2 px-3 py-2 bg-[#EF4444]/12 border border-[#EF4444]/50 text-[#EF4444]">
            <AlertOctagon className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="font-mono text-[11px] leading-snug">
              <strong className="block uppercase tracking-wider">
                WYSIWYS VIOLATION
              </strong>
              User sees identical hardware prompt while critical signed bytes
              changed underneath.
            </div>
          </div>
        )}
      </div>

      {/* Interactive Tactile Liquid Glass Confirmation Bar */}
      <div className="px-3.5 py-2.5 border-t border-white/10 bg-black/35">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setDecision(decision === 'rejected' ? 'idle' : 'rejected')}
            className={`flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-full font-mono text-[11px] uppercase tracking-wider border transition-colors cursor-pointer ${
              decision === 'rejected'
                ? 'border-[#EF4444]/60 bg-[#EF4444]/15 text-[#EF4444]'
                : 'border-white/14 bg-white/[0.05] text-[#A3B0C2] hover:text-white hover:border-white/30'
            }`}
          >
            <X className="w-3.5 h-3.5" />
            Reject
          </button>
          <button
            type="button"
            onClick={() => setDecision(decision === 'signed' ? 'idle' : 'signed')}
            className={`flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-full font-mono text-[11px] uppercase tracking-wider border transition-colors cursor-pointer ${
              decision === 'signed'
                ? blindSpotAlert || status !== 'PASS'
                  ? 'border-[#EF4444] bg-[#EF4444]/20 text-[#EF4444]'
                  : 'border-[#22C55E] bg-[#22C55E]/15 text-[#22C55E]'
                : 'border-white/20 bg-white/[0.09] text-white hover:border-white/40'
            }`}
          >
            <Check className="w-3.5 h-3.5" />
            Sign Mock
          </button>
        </div>

        {decision !== 'idle' && (
          <div
            className={`mt-2 px-2.5 py-1.5 font-mono text-[10px] border flex items-center gap-2 ${
              decision === 'rejected'
                ? 'border-[#2E3744] bg-[#12161D] text-[#9AA3AF]'
                : blindSpotAlert || status !== 'PASS'
                  ? 'border-[#EF4444]/50 bg-[#EF4444]/10 text-[#EF4444]'
                  : 'border-[#22C55E]/40 bg-[#22C55E]/10 text-[#22C55E]'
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
        )}
      </div>
    </div>
  );
}
