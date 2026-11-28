'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertOctagon,
  AlertTriangle,
  Check,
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
  deviceLabel = 'Secure Enclave · sRFC 39',
  variant = 'primary',
  blindSpotAlert = false,
  frozenNotice = false,
  compact = false,
}: WalletMockCardProps) {
  const [decision, setDecision] = useState<'idle' | 'signed' | 'rejected'>('idle');
  const palette = getStatusPalette(blindSpotAlert ? 'FAIL' : status);

  const borderTone = blindSpotAlert
    ? 'border-[#FF453A]/70 animate-blindspot'
    : variant === 'mutated' && status === 'PASS'
      ? 'border-[#30D158]/45'
      : 'border-white/16';

  const statusLedColor = blindSpotAlert
    ? 'bg-[#FF453A] shadow-[0_0_10px_rgba(255,69,58,0.85)]'
    : status === 'PASS'
      ? 'bg-[#30D158] shadow-[0_0_10px_rgba(48,209,88,0.85)]'
      : status === 'UNVERIFIABLE'
        ? 'bg-[#FF9F0A] shadow-[0_0_10px_rgba(255,159,10,0.85)]'
        : 'bg-[#FF453A] shadow-[0_0_10px_rgba(255,69,58,0.85)]';

  return (
    <div
      className={`relative liquid-glass rounded-[32px] border ${borderTone} transition-all duration-300 flex flex-col justify-between overflow-hidden`}
    >
      {/* Apple Dynamic Island Style Top Header */}
      <div className="flex items-center justify-between gap-2 px-5 py-3.5 border-b border-white/[0.08] bg-white/[0.025]">
        <div className="flex items-center gap-2 min-w-0">
          <Lock className="w-3.5 h-3.5 text-[#A1A1A6] shrink-0" />
          <span className="font-sans text-xs font-medium text-[#D1D1D6] truncate">
            {deviceLabel}
          </span>
        </div>

        {/* Dynamic Island Status Pill */}
        <div className="flex items-center gap-2 shrink-0">
          {frozenNotice && (
            <span className="font-mono text-[10px] uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#FF453A]/15 text-[#FF453A] border border-[#FF453A]/45">
              Frozen
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/75 border border-white/12 font-mono text-[11px] uppercase">
            <span className={`w-2 h-2 rounded-full ${statusLedColor}`} />
            <span className={palette.text}>{blindSpotAlert ? 'Blind Spot' : status}</span>
          </span>
        </div>
      </div>

      {/* Recessed OLED Clear Signing Viewport */}
      <div
        className={`relative hardware-scanlines bg-[#060609]/92 ${compact ? 'p-4' : 'p-5'} flex-1 flex flex-col gap-4`}
      >
        {preview ? (
          <>
            <div className="space-y-1.5">
              <div className="font-sans text-xs font-medium text-[#A1A1A6]">
                {preview.intent ?? 'Transaction Intent'}
              </div>
              <p
                className={`font-display font-semibold tracking-[-0.02em] text-white leading-snug break-words ${
                  compact ? 'text-[17px]' : 'text-[19px]'
                }`}
              >
                {preview.interpolatedIntent ??
                  preview.renderedText ??
                  'No interpolated intent rendered by Codama.'}
              </p>
            </div>

            {/* iOS Grouped Inset Fields */}
            <div className="rounded-2xl liquid-well divide-y divide-white/[0.07] overflow-hidden">
              {preview.fields.length > 0 ? (
                preview.fields.map((field, idx) => {
                  const looksLikeAddress =
                    field.value.length >= 32 && !field.value.includes(' ');
                  return (
                    <div
                      key={`${field.label}-${idx}`}
                      className="flex items-baseline justify-between gap-3 px-4 py-3 text-xs"
                    >
                      <span className="font-sans text-xs font-medium text-[#A1A1A6] shrink-0">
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
                <div className="px-4 py-3 font-sans text-xs text-[#FF9F0A]">
                  No display fields emitted by Codama AST.
                </div>
              )}
            </div>

            {/* Collapsible Raw Codama Output */}
            {preview.renderedText && (
              <details className="rounded-xl border border-white/[0.08] bg-white/[0.02] group">
                <summary className="px-3.5 py-2.5 font-sans text-xs font-medium text-[#A1A1A6] hover:text-white cursor-pointer list-none flex items-center justify-between">
                  <span>Raw Codama Output</span>
                  <span className="text-[11px] text-[#6E6E73] group-open:hidden">Show</span>
                  <span className="text-[11px] text-[#6E6E73] hidden group-open:inline">Hide</span>
                </summary>
                <div className="px-3.5 pb-3 pt-1.5 border-t border-white/[0.06] font-mono text-xs text-[#D1D1D6] whitespace-pre-wrap [overflow-wrap:anywhere] leading-relaxed">
                  {preview.renderedText}
                </div>
              </details>
            )}
          </>
        ) : (
          <div className="rounded-2xl flex flex-col items-start gap-2.5 py-5 px-4 border border-[#FF9F0A]/40 bg-[#FF9F0A]/[0.08]">
            <div className="flex items-center gap-2 text-[#FF9F0A]">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span className="font-sans text-xs font-semibold uppercase tracking-wider">
                Clear Signing Blocked
              </span>
            </div>
            <p className="font-sans text-xs text-[#E5E5EA] leading-relaxed break-words">
              {errorMessage ??
                'No verified preview could be generated for this transaction message.'}
            </p>
          </div>
        )}

        {/* Blind Spot / Warning Callout */}
        {blindSpotAlert && (
          <div className="rounded-2xl flex items-start gap-2.5 px-4 py-3 bg-[#FF453A]/14 border border-[#FF453A]/45 text-[#FFD0CD]">
            <AlertOctagon className="w-4 h-4 text-[#FF453A] shrink-0 mt-0.5" />
            <div className="font-sans text-xs leading-relaxed">
              <strong className="block font-semibold text-[#FF453A] mb-0.5">
                WYSIWYS Violation
              </strong>
              User sees an identical prompt while critical signed bytes changed underneath.
            </div>
          </div>
        )}
      </div>

      {/* Apple Tactile Liquid Glass Confirmation Bar */}
      <div className="px-5 py-3.5 border-t border-white/[0.08] bg-black/50">
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setDecision(decision === 'rejected' ? 'idle' : 'rejected')}
            className={`flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-full font-sans text-xs font-semibold border transition-all cursor-pointer ${
              decision === 'rejected'
                ? 'border-[#FF453A]/60 bg-[#FF453A]/20 text-[#FF453A]'
                : 'border-white/14 bg-white/[0.07] text-[#E5E5EA] hover:text-white hover:bg-white/[0.12]'
            }`}
          >
            <X className="w-4 h-4" />
            Reject
          </button>
          <button
            type="button"
            onClick={() => setDecision(decision === 'signed' ? 'idle' : 'signed')}
            className={`flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-full font-sans text-xs font-semibold border transition-all cursor-pointer ${
              decision === 'signed'
                ? blindSpotAlert || status !== 'PASS'
                  ? 'border-[#FF453A] bg-[#FF453A]/22 text-[#FF453A]'
                  : 'border-[#30D158] bg-[#30D158]/20 text-[#30D158]'
                : 'bg-white text-black border-white hover:bg-white/90'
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
                    ? 'border-white/14 bg-white/[0.05] text-[#D1D1D6]'
                    : blindSpotAlert || status !== 'PASS'
                      ? 'border-[#FF453A]/50 bg-[#FF453A]/14 text-[#FFD0CD]'
                      : 'border-[#30D158]/40 bg-[#30D158]/14 text-[#B8F5C8]'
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
                      DANGER: User would have signed a compromised transaction!
                    </span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>Verified Clear Signing mock approved (simulation only).</span>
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
