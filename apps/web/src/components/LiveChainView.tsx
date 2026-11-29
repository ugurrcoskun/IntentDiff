'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  Binary,
  CheckCircle2,
  ExternalLink,
  Globe,
  Loader2,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type {
  DevnetDeploymentInfo,
  LiveChainInspectionReport,
  LiveInspectApiResponse,
  LiveTxInstructionReport,
  SolanaCluster,
} from '@/lib/types';
import { truncateAddress } from '@/lib/format';
import { useLocale } from '@/lib/i18n';
import { WalletMockCard } from './WalletMockCard';

interface LiveChainViewProps {
  devnet: DevnetDeploymentInfo | null;
}

interface CuratedTxSample {
  id: string;
  label: string;
  badge: string;
  badgeTone: 'clear' | 'guarded';
  cluster: SolanaCluster;
  signature: string;
  note: string;
}

function verdictStyle(
  verdict: LiveChainInspectionReport['overallVerdict'],
  isTr: boolean,
) {
  switch (verdict) {
    case 'CLEAR_SIGNED':
      return {
        border: 'border-emerald-200',
        pill: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        label: isTr ? 'DOĞRULANDI (CLEAR SIGNED)' : 'CLEAR SIGNED',
      };
    case 'GUARDED_WARNING':
      return {
        border: 'border-red-200',
        pill: 'bg-red-50 text-red-700 border-red-200',
        label: isTr ? 'KORUMALI UYARI' : 'GUARDED WARNING',
      };
    case 'PARTIAL_BLIND_SIGNING':
      return {
        border: 'border-amber-200',
        pill: 'bg-amber-50 text-amber-700 border-amber-200',
        label: isTr ? 'KISMİ CLEAR SIGNING' : 'PARTIAL CLEAR SIGNING',
      };
    default:
      return {
        border: 'border-amber-200',
        pill: 'bg-amber-50 text-amber-700 border-amber-200',
        label: isTr ? 'KÖR İMZALAMA RİSKİ' : 'BLIND SIGNING EXPOSURE',
      };
  }
}

function formatIxStatus(status: LiveTxInstructionReport['clearSigningStatus'], isTr: boolean) {
  if (!isTr) return status.replace(/_/g, ' ');
  switch (status) {
    case 'VERIFIED_PREVIEW':
      return 'DOĞRULANDI';
    case 'GUARDED_LAYOUT':
      return 'KORUMALI DÜZEN';
    case 'UNRESOLVED_ALT':
      return 'ÇÖZÜMLENEMEYEN ALT';
    case 'NO_IDL_AVAILABLE':
      return 'IDL YOK (KÖR RİSK)';
    default:
      return String(status).replace(/_/g, ' ');
  }
}

function InstructionInspectCard({
  ix,
  isTr,
}: {
  ix: LiveTxInstructionReport;
  isTr: boolean;
}) {
  const isVerified = ix.clearSigningStatus === 'VERIFIED_PREVIEW';
  const isGuarded =
    ix.clearSigningStatus === 'GUARDED_LAYOUT' ||
    ix.clearSigningStatus === 'UNRESOLVED_ALT';

  const badgeTone = isVerified
    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
    : isGuarded
      ? 'border-red-200 bg-red-50 text-red-700'
      : 'border-amber-200 bg-amber-50 text-amber-700';

  return (
    <div
      className={`apple-glass-light rounded-[28px] overflow-hidden ${
        isGuarded ? 'border-red-300' : ''
      }`}
    >
      <div className="px-5 py-4 border-b border-black/[0.06] bg-white/60 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="font-mono text-xs px-2.5 py-0.5 rounded-full bg-black/[0.05] text-[#3F3F46] font-semibold">
            IX #{String(ix.index + 1).padStart(2, '0')}
          </span>
          <span className="font-display font-semibold text-lg text-[#0A0A0D] truncate">
            {ix.programLabel}
          </span>
          <span
            title={ix.programAddress}
            className="font-mono text-xs text-[#71717A] hidden sm:inline"
          >
            {truncateAddress(ix.programAddress, 8, 6)}
          </span>
        </div>
        <span
          className={`font-mono text-[11px] uppercase tracking-wider px-3 py-1 rounded-full border font-semibold ${badgeTone}`}
        >
          {formatIxStatus(ix.clearSigningStatus, isTr)}
        </span>
      </div>

      <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-4">
          {ix.warning && (
            <div
              className={`rounded-2xl px-4 py-3.5 border font-sans text-xs leading-relaxed flex items-start gap-2.5 ${
                isGuarded
                  ? 'border-red-200 bg-red-50 text-red-900'
                  : 'border-amber-200 bg-amber-50 text-amber-900'
              }`}
            >
              {isGuarded ? (
                <AlertOctagon className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              )}
              <div>
                {ix.errorCode && (
                  <strong className="block font-mono text-[11px] tracking-wider uppercase mb-0.5">
                    {ix.errorCode}
                  </strong>
                )}
                <span>{ix.warning}</span>
              </div>
            </div>
          )}

          <div>
            <div className="font-sans text-xs font-semibold text-[#52525B] mb-2">
              {isTr ? `Hesaplar (${ix.accountCount})` : `Accounts (${ix.accountCount})`}
            </div>
            <div className="rounded-2xl bg-white border border-black/[0.07] divide-y divide-black/[0.06] max-h-60 overflow-y-auto">
              {ix.accounts.length > 0 ? (
                ix.accounts.map((acc) => (
                  <div
                    key={`${ix.index}-${acc.index}-${acc.address}`}
                    className="px-4 py-2.5 flex items-center justify-between gap-2 font-mono text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[#71717A] shrink-0">[{acc.index}]</span>
                      <span title={acc.address} className="text-[#0A0A0D] truncate">
                        {acc.address}
                      </span>
                    </div>
                    <span
                      className={`text-[10px] uppercase tracking-wider px-2.5 py-0.5 rounded-full border shrink-0 ${
                        acc.role.includes('SIGNER')
                          ? 'border-amber-200 bg-amber-50 text-amber-700 font-semibold'
                          : 'border-black/[0.07] bg-black/[0.03] text-[#52525B]'
                      }`}
                    >
                      {acc.role}
                    </span>
                  </div>
                ))
              ) : (
                <div className="px-4 py-3 font-sans text-xs text-[#71717A]">
                  {isTr
                    ? 'Bu komutta referans verilen hesap yok.'
                    : 'No accounts referenced by this instruction.'}
                </div>
              )}
            </div>
          </div>

          <details className="rounded-2xl bg-white border border-black/[0.07] group overflow-hidden">
            <summary className="px-4 py-3 flex items-center justify-between font-mono text-xs text-[#52525B] hover:text-[#0A0A0D] cursor-pointer list-none">
              <span className="inline-flex items-center gap-2">
                <Binary className="w-3.5 h-3.5" />
                {isTr
                  ? `Komut Verisi Hex (${ix.dataLength} bayt)`
                  : `Instruction Data Hex (${ix.dataLength} bytes)`}
              </span>
              <span className="text-[11px] group-open:hidden">{isTr ? 'Göster' : 'Show'}</span>
              <span className="text-[11px] hidden group-open:inline">{isTr ? 'Gizle' : 'Hide'}</span>
            </summary>
            <div className="px-4 pb-3.5 pt-2 border-t border-black/[0.06] font-mono text-xs text-[#27272A] break-all">
              {ix.dataHex || (isTr ? '(boş)' : '(empty)')}
            </div>
          </details>
        </div>

        <div className="lg:col-span-5">
          <WalletMockCard
            preview={ix.preview}
            status={isVerified ? 'PASS' : isGuarded ? 'FAIL' : 'UNVERIFIABLE'}
            errorMessage={ix.warning}
            deviceLabel={isTr ? 'Canlı RPC · sRFC 39' : 'Live RPC · sRFC 39'}
            blindSpotAlert={isGuarded}
            compact
          />
        </div>
      </div>
    </div>
  );
}

export function LiveChainView({ devnet }: LiveChainViewProps) {
  const { locale } = useLocale();
  const isTr = locale === 'tr';

  const samples: CuratedTxSample[] = [
    ...(devnet?.sampleSwapSignature
      ? [
          {
            id: 'devnet-intentdiff-swap',
            label: isTr ? 'IntentDiff Canlı Devnet Takas İşlemi' : 'IntentDiff Live Devnet Swap Tx',
            badge: isTr ? 'DOĞRULANDI' : 'CLEAR SIGNED',
            badgeTone: 'clear' as const,
            cluster: 'devnet' as SolanaCluster,
            signature: devnet.sampleSwapSignature,
            note: isTr
              ? 'Devnet üzerindeki gerçek Anchor programımızda çalışan swap_exact_in (100 USDC → min 0.62 SOL) işlemi.'
              : 'Real on-chain swap_exact_in (100 USDC → min 0.62 SOL) executed on our Devnet Anchor program.',
          },
        ]
      : []),
    {
      id: 'devnet-stake-live',
      label: isTr ? 'Canlı Devnet Stake İşlemi (Clock Hatası)' : 'Live Devnet Stake Tx (Clock Bug)',
      badge: isTr ? 'KORUMALI UYARI' : 'GUARDED ALERT',
      badgeTone: 'guarded' as const,
      cluster: 'devnet',
      signature:
        '3gKCgRVBhiLhFJjJsDiFSpYE4sEdX1FZbqzdPHTcAG3p8GDYsWEzpq5WdZuWMF5nRGYWEbgbEvZRyLJZgf6KQGPW',
      note: isTr
        ? 'Deactivate + eski 5 hesaplı Withdraw Clock düzeni korumasını gösteren gerçek Devnet işlemi.'
        : 'Real finalized Devnet transaction showing Deactivate + legacy 5-account Withdraw Clock layout guard.',
    },
  ];

  const [cluster, setCluster] = useState<SolanaCluster>('devnet');
  const [signature, setSignature] = useState(samples[0]?.signature ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<LiveChainInspectionReport | null>(null);
  const didAutoInspectRef = useRef(false);

  const inspect = useCallback(async (sig: string, targetCluster: SolanaCluster) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/inspect-tx', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ signature: sig.trim(), cluster: targetCluster }),
      });
      const json = (await res.json()) as LiveInspectApiResponse & {
        error?: string;
      };
      if (!res.ok) {
        throw new Error(json.error ?? `RPC inspection failed (${res.status})`);
      }
      setReport(json.report);
    } catch (err) {
      setError((err as Error).message || 'Could not inspect on-chain transaction.');
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const defaultSig = samples[0]?.signature ?? '';
  const defaultCluster: SolanaCluster = samples[0]?.cluster ?? 'devnet';

  useEffect(() => {
    if (didAutoInspectRef.current || !defaultSig) return;
    didAutoInspectRef.current = true;
    void inspect(defaultSig, defaultCluster);
  }, [inspect, defaultSig, defaultCluster]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!signature.trim()) return;
    void inspect(signature, cluster);
  };

  const style = report ? verdictStyle(report.overallVerdict, isTr) : null;

  return (
    <div className="space-y-6">
      {/* Editorial Serif Header + Apple Light Spotlight Bar */}
      <section className="space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <h1 className="font-serif text-4xl sm:text-[46px] leading-[1.02] tracking-[-0.025em] text-[#0A0A0D]">
              {isTr ? (
                <>
                  Canlı <em className="italic font-normal">Zincir Denetçisi</em>
                </>
              ) : (
                <>
                  Live <em className="italic font-normal">Chain Auditor</em>
                </>
              )}
            </h1>
            <p className="text-[15px] text-[#52525B] mt-1.5">
              {isTr
                ? 'Herhangi bir gerçek Solana Devnet veya Mainnet işlemini doğrudan JSON-RPC üzerinden denetleyin.'
                : 'Inspect any real Solana Devnet or Mainnet transaction directly over JSON-RPC.'}
            </p>
          </div>

          <div className="inline-flex p-1 rounded-xl bg-black/[0.045] border border-black/[0.06] shrink-0 self-start">
            {(['devnet', 'mainnet-beta'] as SolanaCluster[]).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCluster(c)}
                className={`px-4 py-1.5 rounded-lg font-sans text-xs font-semibold cursor-pointer transition-colors ${
                  cluster === c
                    ? 'bg-white text-[#0A0A0D] shadow-xs'
                    : 'text-[#52525B] hover:text-[#0A0A0D]'
                }`}
              >
                {c === 'mainnet-beta' ? 'Mainnet' : 'Devnet'}
              </button>
            ))}
          </div>
        </div>

        <div className="apple-glass-light rounded-[28px] p-5 sm:p-6 space-y-5">
          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#71717A] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={signature}
                onChange={(e) => setSignature(e.target.value)}
                placeholder={
                  isTr
                    ? 'Base58 Solana işlem imzasını yapıştırın...'
                    : 'Paste Base58 Solana transaction signature...'
                }
                aria-label={isTr ? 'Solana işlem imzası' : 'Solana transaction signature'}
                className="w-full pl-11 pr-4 py-3 rounded-xl bg-white border border-black/[0.1] focus:border-[#0A0A0D] focus:outline-none font-mono text-[13px] text-[#0A0A0D] placeholder:text-[#A1A1AA] transition-colors"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !signature.trim()}
              className="apple-btn-ink inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-sans text-sm font-semibold cursor-pointer shrink-0 disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Globe className="w-4 h-4" />
              )}
              {isTr ? 'Canlı İşlemi Denetle' : 'Inspect Live Tx'}
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {samples.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setCluster(s.cluster);
                  setSignature(s.signature);
                  void inspect(s.signature, s.cluster);
                }}
                className="text-left p-4 rounded-2xl border border-black/[0.07] bg-white/85 hover:bg-white hover:border-black/20 transition-all cursor-pointer group flex flex-col justify-between gap-2 shadow-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display font-semibold text-base text-[#0A0A0D]">
                    {s.label}
                  </span>
                  <span
                    className={`font-mono text-[10px] uppercase px-2.5 py-0.5 rounded-full border shrink-0 font-semibold ${
                      s.badgeTone === 'clear'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        : 'border-red-200 bg-red-50 text-red-700'
                    }`}
                  >
                    {s.badge}
                  </span>
                </div>
                <p className="font-sans text-xs text-[#52525B] leading-relaxed">{s.note}</p>
                <div className="flex items-center justify-between font-mono text-xs text-[#71717A] pt-1">
                  <span>{truncateAddress(s.signature, 10, 8)}</span>
                  <span className="inline-flex items-center gap-1 text-[#0A0A0D] font-sans font-semibold">
                    {isTr ? 'Canlı Denetle' : 'Audit Live'} <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 font-sans text-sm text-red-800 flex items-center gap-2.5">
          <ShieldAlert className="w-4 h-4 text-red-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {report && style && (
        <>
          <section className={`apple-glass-light rounded-[28px] border ${style.border} p-6 space-y-4`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 flex-wrap">
                <span
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full border font-mono text-xs font-semibold uppercase tracking-wider ${style.pill}`}
                >
                  {report.overallVerdict === 'CLEAR_SIGNED' ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <ShieldCheck className="w-4 h-4" />
                  )}
                  {style.label}
                </span>
                <span className="font-mono text-xs text-[#3F3F46] uppercase">
                  {report.cluster} · {report.messageVersion.toUpperCase()} · {report.txStatus}
                </span>
                {report.slot !== null && (
                  <span className="font-mono text-xs text-[#71717A]">
                    SLOT {report.slot.toLocaleString()}
                  </span>
                )}
              </div>

              <a
                href={report.explorerUrl}
                target="_blank"
                rel="noreferrer"
                className="apple-btn-light inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl font-sans text-xs font-semibold"
              >
                Solana Explorer
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <p className="font-sans text-sm text-[#27272A] leading-relaxed">
              {report.summaryLine}
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-1 font-mono">
              <div className="rounded-2xl bg-white border border-black/[0.07] px-4 py-3">
                <div className="text-[11px] uppercase text-[#71717A]">
                  {isTr ? 'Komutlar' : 'Instructions'}
                </div>
                <div className="text-lg font-bold text-[#0A0A0D] mt-0.5">
                  {report.instructionCount}
                </div>
              </div>
              <div className="rounded-2xl bg-white border border-black/[0.07] px-4 py-3">
                <div className="text-[11px] uppercase text-[#71717A]">Clear Signed</div>
                <div className="text-lg font-bold text-emerald-700 mt-0.5">
                  {report.clearSignedCount}
                </div>
              </div>
              <div className="rounded-2xl bg-white border border-black/[0.07] px-4 py-3">
                <div className="text-[11px] uppercase text-[#71717A]">
                  {isTr ? 'Kör Risk' : 'Blind Exposure'}
                </div>
                <div className="text-lg font-bold text-amber-700 mt-0.5">
                  {report.blindSigningCount}
                </div>
              </div>
              <div className="rounded-2xl bg-white border border-black/[0.07] px-4 py-3">
                <div className="text-[11px] uppercase text-[#71717A]">
                  {isTr ? 'Korumalı Uyarı' : 'Guarded Alerts'}
                </div>
                <div className="text-lg font-bold text-red-600 mt-0.5">
                  {report.guardedCount}
                </div>
              </div>
              <div className="rounded-2xl bg-white border border-black/[0.07] px-4 py-3 col-span-2 sm:col-span-1">
                <div className="text-[11px] uppercase text-[#71717A]">
                  {isTr ? 'İmzacı / ALT' : 'Signers / ALTs'}
                </div>
                <div className="text-lg font-bold text-[#0A0A0D] mt-0.5">
                  {report.signerCount} / {report.addressTableLookupCount}
                </div>
              </div>
            </div>
          </section>

          <div className="space-y-4">
            {report.instructions.map((ix) => (
              <InstructionInspectCard key={ix.index} ix={ix} isTr={isTr} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
