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
import { truncateAddress } from '@/lib/format';
import { useLocale } from '@/lib/i18n';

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
  const { locale } = useLocale();
  const isTr = locale === 'tr';
  const [decision, setDecision] = useState<'idle' | 'signed' | 'rejected'>('idle');

  const statusLabel = blindSpotAlert
    ? isTr
      ? 'Kör Nokta'
      : 'Blind Spot'
    : isTr
      ? status === 'PASS'
        ? 'Geçti'
        : status === 'FAIL'
          ? 'Hata'
          : 'Doğrulanamaz'
      : status;

  const borderTone = blindSpotAlert
    ? 'border-red-300 ring-2 ring-red-500/20'
    : variant === 'mutated' && status === 'PASS'
      ? 'border-emerald-300'
      : 'border-black/[0.09]';

  const statusDotColor = blindSpotAlert
    ? 'bg-[#FF453A]'
    : status === 'PASS'
      ? 'bg-[#30D158]'
      : status === 'UNVERIFIABLE'
        ? 'bg-[#FF9F0A]'
        : 'bg-[#FF453A]';

  const statusTextColor = blindSpotAlert
    ? 'text-[#FF6961]'
    : status === 'PASS'
      ? 'text-[#30D158]'
      : status === 'UNVERIFIABLE'
        ? 'text-[#FFB340]'
        : 'text-[#FF6961]';

  return (
    <div
      className={`relative apple-glass-light rounded-[30px] border ${borderTone} transition-all duration-300 flex flex-col justify-between overflow-hidden`}
    >
      {/* Apple iOS Soft Mist Header with Dark Dynamic Island Status Pill */}
      <div className="flex items-center justify-between gap-2 px-5 py-3.5 border-b border-black/[0.07] bg-white/35">
        <div className="flex items-center gap-2 min-w-0">
          <Lock className="w-3.5 h-3.5 text-[#71717A] shrink-0" />
          <span className="font-sans text-xs font-medium text-[#3F3F46] truncate">
            {deviceLabel}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {frozenNotice && (
            <span className="font-mono text-[10px] uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-red-50 text-red-600 border border-red-200 font-semibold">
              {isTr ? 'Dondu' : 'Frozen'}
            </span>
          )}
          {/* Iconic Dark Dynamic Island Status Pill */}
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0A0A0D] font-mono text-[10px] uppercase tracking-wider shadow-xs">
            <span className={`w-1.5 h-1.5 rounded-full ${statusDotColor}`} />
            <span className={statusTextColor}>{statusLabel}</span>
          </span>
        </div>
      </div>

      {/* Crisp iOS Wallet Viewport */}
      <div className={`${compact ? 'p-4' : 'p-5'} flex-1 flex flex-col gap-4 bg-white/20`}>
        {preview ? (
          <>
            <div className="space-y-1">
              <div className="font-sans text-xs font-medium text-[#71717A]">
                {preview.intent ?? (isTr ? 'İşlem Niyeti' : 'Transaction Intent')}
              </div>
              <p
                className={`font-serif text-[#0A0A0D] leading-snug break-words ${
                  compact ? 'text-[22px]' : 'text-[26px]'
                }`}
              >
                {preview.interpolatedIntent ??
                  preview.renderedText ??
                  (isTr
                    ? 'Codama tarafından okunabilir bir niyet üretilmedi.'
                    : 'No interpolated intent rendered by Codama.')}
              </p>
            </div>

            {/* Apple iOS Light Grouped Inset Rows */}
            <div className="rounded-2xl apple-well-light divide-y divide-black/[0.06] overflow-hidden">
              {preview.fields.length > 0 ? (
                preview.fields.map((field, idx) => {
                  const looksLikeAddress =
                    field.value.length >= 32 && !field.value.includes(' ');
                  return (
                    <div
                      key={`${field.label}-${idx}`}
                      className="flex items-baseline justify-between gap-3 px-4 py-3 text-xs"
                    >
                      <span className="font-sans text-xs font-medium text-[#52525B] shrink-0">
                        {field.label}
                      </span>
                      <span
                        title={field.value}
                        className="font-mono text-[13px] font-semibold text-[#0A0A0D] text-right break-all"
                      >
                        {looksLikeAddress
                          ? truncateAddress(field.value, 8, 6)
                          : field.value}
                      </span>
                    </div>
                  );
                })
              ) : (
                <div className="px-4 py-3 font-sans text-xs text-amber-700">
                  {isTr
                    ? 'Codama AST hiçbir gösterim alanı üretmedi.'
                    : 'No display fields emitted by Codama AST.'}
                </div>
              )}
            </div>

            {/* Collapsible Raw Codama Output */}
            {preview.renderedText && (
              <details className="rounded-xl border border-black/[0.07] bg-white/70 group">
                <summary className="px-3.5 py-2.5 font-sans text-xs font-medium text-[#52525B] hover:text-[#0A0A0D] cursor-pointer list-none flex items-center justify-between">
                  <span>{isTr ? 'Ham Codama Çıktısı' : 'Raw Codama Output'}</span>
                  <span className="text-[11px] text-[#71717A] group-open:hidden">
                    {isTr ? 'Göster' : 'Show'}
                  </span>
                  <span className="text-[11px] text-[#71717A] hidden group-open:inline">
                    {isTr ? 'Gizle' : 'Hide'}
                  </span>
                </summary>
                <div className="px-3.5 pb-3 pt-1.5 border-t border-black/[0.06] font-mono text-xs text-[#27272A] whitespace-pre-wrap [overflow-wrap:anywhere] leading-relaxed">
                  {preview.renderedText}
                </div>
              </details>
            )}
          </>
        ) : (
          <div className="rounded-2xl flex flex-col items-start gap-2.5 py-5 px-4 border border-amber-200 bg-amber-50">
            <div className="flex items-center gap-2 text-amber-700">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span className="font-sans text-xs font-semibold uppercase tracking-wider">
                {isTr ? 'Clear Signing Engellendi' : 'Clear Signing Blocked'}
              </span>
            </div>
            <p className="font-sans text-xs text-amber-900 leading-relaxed break-words">
              {errorMessage ??
                (isTr
                  ? 'Bu işlem mesajı için doğrulanmış bir önizleme üretilemedi.'
                  : 'No verified preview could be generated for this transaction message.')}
            </p>
          </div>
        )}

        {blindSpotAlert && (
          <div className="rounded-2xl flex items-start gap-2.5 px-4 py-3 bg-red-50 border border-red-200 text-red-900">
            <AlertOctagon className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <div className="font-sans text-xs leading-relaxed">
              <strong className="block font-semibold text-red-700 mb-0.5">
                {isTr ? 'WYSIWYS İhlali' : 'WYSIWYS Violation'}
              </strong>
              {isTr
                ? 'Arka planda kritik byte’lar değişirken kullanıcı birebir aynı ekranı görüyor.'
                : 'User sees an identical prompt while critical signed bytes changed underneath.'}
            </div>
          </div>
        )}
      </div>

      {/* Apple iOS Soft Confirmation Bar */}
      <div className="px-5 py-3.5 border-t border-black/[0.07] bg-white/35">
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setDecision(decision === 'rejected' ? 'idle' : 'rejected')}
            className={`flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl font-sans text-xs font-semibold border transition-all cursor-pointer ${
              decision === 'rejected'
                ? 'border-red-300 bg-red-50 text-red-700'
                : 'border-black/[0.09] bg-black/[0.04] text-[#27272A] hover:bg-black/[0.08]'
            }`}
          >
            <X className="w-4 h-4" />
            {isTr ? 'Reddet' : 'Reject'}
          </button>
          <button
            type="button"
            onClick={() => setDecision(decision === 'signed' ? 'idle' : 'signed')}
            className={`flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl font-sans text-xs font-semibold border transition-all cursor-pointer ${
              decision === 'signed'
                ? blindSpotAlert || status !== 'PASS'
                  ? 'border-red-600 bg-red-600 text-white'
                  : 'border-emerald-600 bg-emerald-600 text-white'
                : 'bg-[#0A0A0D] text-white border-[#0A0A0D] hover:bg-[#1E1E24]'
            }`}
          >
            <Check className="w-4 h-4" />
            {isTr ? 'Simülasyon İmzala' : 'Sign Mock'}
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
                    ? 'border-black/10 bg-black/[0.04] text-[#3F3F46]'
                    : blindSpotAlert || status !== 'PASS'
                      ? 'border-red-200 bg-red-50 text-red-800'
                      : 'border-emerald-200 bg-emerald-50 text-emerald-900'
                }`}
              >
                {decision === 'rejected' ? (
                  <>
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>
                      {isTr
                        ? 'Simülasyon imzası yayınlanmadan iptal edildi.'
                        : 'Mock signature aborted before broadcast.'}
                    </span>
                  </>
                ) : blindSpotAlert || status !== 'PASS' ? (
                  <>
                    <ShieldAlert className="w-4 h-4 shrink-0 text-red-600" />
                    <span>
                      {isTr
                        ? 'TEHLİKE: Kullanıcı bozuk veya yanıltıcı bir işlemi imzalamış olacaktı!'
                        : 'DANGER: User would have signed a compromised transaction!'}
                    </span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600" />
                    <span>
                      {isTr
                        ? 'Doğrulanmış Clear Signing simülasyonu onaylandı.'
                        : 'Verified Clear Signing mock approved (simulation only).'}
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
