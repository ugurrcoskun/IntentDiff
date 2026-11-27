'use client';

import React, { useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Binary,
  CheckCircle2,
  ExternalLink,
  Globe,
  Loader2,
  Radio,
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
import { WalletMockCard } from './WalletMockCard';

interface LiveChainViewProps {
  devnet: DevnetDeploymentInfo | null;
}

interface CuratedTxSample {
  id: string;
  label: string;
  cluster: SolanaCluster;
  signature: string;
  note: string;
}

const DEFAULT_SAMPLES: CuratedTxSample[] = [
  {
    id: 'devnet-stake-live',
    label: 'Live Devnet Stake Tx',
    cluster: 'devnet',
    signature:
      '3gKCgRVBhiLhFJjJsDiFSpYE4sEdX1FZbqzdPHTcAG3p8GDYsWEzpq5WdZuWMF5nRGYWEbgbEvZRyLJZgf6KQGPW',
    note: 'Real finalized Devnet transaction touching Solana Stake Program',
  },
];

function verdictStyle(verdict: LiveChainInspectionReport['overallVerdict']) {
  switch (verdict) {
    case 'CLEAR_SIGNED':
      return {
        border: 'border-[#22C55E]/50',
        bg: 'bg-[#22C55E]/10',
        text: 'text-[#22C55E]',
        label: 'CLEAR SIGNED',
      };
    case 'GUARDED_WARNING':
      return {
        border: 'border-[#EF4444]/60',
        bg: 'bg-[#EF4444]/12',
        text: 'text-[#EF4444]',
        label: 'GUARDED WARNING',
      };
    case 'PARTIAL_BLIND_SIGNING':
      return {
        border: 'border-[#F59E0B]/50',
        bg: 'bg-[#F59E0B]/10',
        text: 'text-[#F59E0B]',
        label: 'PARTIAL CLEAR SIGNING',
      };
    default:
      return {
        border: 'border-[#F59E0B]/50',
        bg: 'bg-[#F59E0B]/10',
        text: 'text-[#F59E0B]',
        label: 'BLIND SIGNING EXPOSURE',
      };
  }
}

function InstructionInspectCard({ ix }: { ix: LiveTxInstructionReport }) {
  const isVerified = ix.clearSigningStatus === 'VERIFIED_PREVIEW';
  const isGuarded =
    ix.clearSigningStatus === 'GUARDED_LAYOUT' ||
    ix.clearSigningStatus === 'UNRESOLVED_ALT';

  const badgeTone = isVerified
    ? 'border-[#22C55E]/50 bg-[#22C55E]/10 text-[#22C55E]'
    : isGuarded
      ? 'border-[#EF4444]/60 bg-[#EF4444]/15 text-[#EF4444]'
      : 'border-[#F59E0B]/50 bg-[#F59E0B]/10 text-[#F59E0B]';

  return (
    <div
      className={`border bg-[#0E1116] ${
        isGuarded
          ? 'border-[#EF4444]/60'
          : isVerified
            ? 'border-[#22C55E]/40'
            : 'border-[#202630]'
      }`}
    >
      <div className="px-4 py-3 border-b border-[#202630] bg-[#11151C] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="font-mono text-[10px] px-1.5 py-0.5 border border-[#2E3744] bg-[#090B0E] text-[#9AA3AF]">
            IX #{String(ix.index + 1).padStart(2, '0')}
          </span>
          <span className="font-display font-bold text-sm text-[#F3F4F0] truncate">
            {ix.programLabel}
          </span>
          <span
            title={ix.programAddress}
            className="font-mono text-[11px] text-[#8792A1] hidden sm:inline"
          >
            {truncateAddress(ix.programAddress, 8, 6)}
          </span>
        </div>
        <span
          className={`font-mono text-[10px] uppercase tracking-wider px-2 py-0.5 border ${badgeTone}`}
        >
          {ix.clearSigningStatus.replace(/_/g, ' ')}
        </span>
      </div>

      <div className="p-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Decoded Accounts & Raw Data */}
        <div className="lg:col-span-7 space-y-3">
          {ix.warning && (
            <div
              className={`px-3 py-2.5 border font-mono text-[11px] leading-relaxed flex items-start gap-2 ${
                isGuarded
                  ? 'border-[#EF4444]/50 bg-[#EF4444]/10 text-[#EF4444]'
                  : 'border-[#F59E0B]/40 bg-[#F59E0B]/[0.07] text-[#F59E0B]'
              }`}
            >
              {isGuarded ? (
                <AlertOctagon className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <div>
                {ix.errorCode && (
                  <strong className="block text-[10px] tracking-wider uppercase mb-0.5">
                    {ix.errorCode}
                  </strong>
                )}
                <span>{ix.warning}</span>
              </div>
            </div>
          )}

          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#8792A1] mb-1.5">
              ACCOUNTS ({ix.accountCount})
            </div>
            <div className="border border-[#1E2530] bg-[#090B0E] divide-y divide-[#171D26] max-h-56 overflow-y-auto">
              {ix.accounts.length > 0 ? (
                ix.accounts.map((acc) => (
                  <div
                    key={`${ix.index}-${acc.index}-${acc.address}`}
                    className="px-3 py-1.5 flex items-center justify-between gap-2 font-mono text-[11px]"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[#8792A1] text-[10px] shrink-0">
                        [{acc.index}]
                      </span>
                      <span
                        title={acc.address}
                        className="text-[#D7DCE2] truncate"
                      >
                        {acc.address}
                      </span>
                    </div>
                    <span
                      className={`text-[9px] uppercase tracking-wider px-1.5 py-0.5 border shrink-0 ${
                        acc.role.includes('SIGNER')
                          ? 'border-[#F59E0B]/50 bg-[#F59E0B]/10 text-[#F59E0B]'
                          : 'border-[#252D39] bg-[#11151C] text-[#9AA3AF]'
                      }`}
                    >
                      {acc.role}
                    </span>
                  </div>
                ))
              ) : (
                <div className="px-3 py-2 font-mono text-[11px] text-[#8792A1]">
                  No accounts referenced by this instruction.
                </div>
              )}
            </div>
          </div>

          <div className="border border-[#1E2530] bg-[#090B0E] px-3 py-2">
            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[#8792A1] mb-1">
              <span className="inline-flex items-center gap-1.5">
                <Binary className="w-3 h-3" />
                INSTRUCTION DATA HEX
              </span>
              <span>{ix.dataLength} bytes</span>
            </div>
            <div className="font-mono text-[11px] text-[#9AA3AF] break-all">
              {ix.dataHex || '(empty)'}
            </div>
          </div>
        </div>

        {/* Right: Codama Clear Signing Preview */}
        <div className="lg:col-span-5">
          <WalletMockCard
            preview={ix.preview}
            status={
              isVerified ? 'PASS' : isGuarded ? 'FAIL' : 'UNVERIFIABLE'
            }
            errorMessage={ix.warning}
            deviceLabel="LIVE RPC // sRFC-39 RENDER"
            blindSpotAlert={isGuarded}
            compact
          />
        </div>
      </div>
    </div>
  );
}

export function LiveChainView({ devnet }: LiveChainViewProps) {
  const samples: CuratedTxSample[] = [
    ...(devnet?.sampleSwapSignature
      ? [
          {
            id: 'devnet-intentdiff-swap',
            label: 'IntentDiff Live Devnet Swap Tx',
            cluster: 'devnet' as SolanaCluster,
            signature: devnet.sampleSwapSignature,
            note: 'Real on-chain swap_exact_in transaction executed on our Devnet Anchor program',
          },
        ]
      : []),
    ...DEFAULT_SAMPLES,
  ];

  const [cluster, setCluster] = useState<SolanaCluster>('devnet');
  const [signature, setSignature] = useState(samples[0]?.signature ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<LiveChainInspectionReport | null>(null);

  const inspect = async (sig: string, targetCluster: SolanaCluster) => {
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
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!signature.trim()) return;
    void inspect(signature, cluster);
  };

  const style = report ? verdictStyle(report.overallVerdict) : null;

  return (
    <div className="space-y-5 animate-reveal">
      {/* Header & Live RPC Input Bar */}
      <section className="border border-[#202630] bg-[#0E1116] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[#8792A1]">
              <Radio className="w-3.5 h-3.5 text-[#22C55E]" />
              LIVE SOLANA JSON-RPC // WIRE MESSAGE CLEAR SIGNING AUDIT
            </div>
            <h2 className="font-display font-bold text-lg sm:text-xl text-[#F3F4F0]">
              Inspect Any Live Devnet or Mainnet Transaction
            </h2>
            <p className="text-xs text-[#9AA3AF] max-w-2xl">
              Fetches raw wire bytes via Solana RPC, decodes legacy/v0 messages with{' '}
              <code className="font-mono text-[#D7DCE2]">@solana/kit</code>, guards
              unsafe layouts &amp; ALTs, and renders supported instructions through{' '}
              <code className="font-mono text-[#D7DCE2]">
                @codama/dynamic-instructions@1.0.0
              </code>
              .
            </p>
          </div>

          <div className="inline-flex border border-[#252D39] bg-[#090B0E] shrink-0 self-start">
            {(['devnet', 'mainnet-beta'] as SolanaCluster[]).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCluster(c)}
                className={`px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider cursor-pointer transition-colors ${
                  cluster === c
                    ? 'bg-[#171D26] text-[#22C55E]'
                    : 'text-[#9AA3AF] hover:text-[#F3F4F0]'
                }`}
              >
                {c === 'mainnet-beta' ? 'Mainnet' : 'Devnet'}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#8792A1] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={signature}
              onChange={(e) => setSignature(e.target.value)}
              placeholder="Paste Base58 Solana transaction signature..."
              aria-label="Solana transaction signature"
              className="w-full pl-9 pr-3 py-2.5 bg-[#090B0E] border border-[#252D39] focus:border-[#22C55E] focus:outline-none font-mono text-xs text-[#F3F4F0] placeholder:text-[#5F6978]"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !signature.trim()}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-[#22C55E]/60 bg-[#22C55E]/15 hover:bg-[#22C55E]/25 disabled:opacity-50 font-mono text-xs uppercase tracking-wider text-[#22C55E] cursor-pointer shrink-0"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Globe className="w-4 h-4" />
            )}
            Inspect Live Tx
          </button>
        </form>

        {/* Quick 1-click real on-chain samples */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#8792A1]">
            1-Click Real On-Chain Samples:
          </span>
          {samples.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setCluster(s.cluster);
                setSignature(s.signature);
                void inspect(s.signature, s.cluster);
              }}
              title={s.note}
              className="px-2.5 py-1 border border-[#252D39] bg-[#090B0E] hover:border-[#22C55E]/60 font-mono text-[11px] text-[#D7DCE2] hover:text-[#22C55E] cursor-pointer transition-colors"
            >
              {s.label} ({s.cluster === 'devnet' ? 'Devnet' : 'Mainnet'})
            </button>
          ))}
        </div>
      </section>

      {error && (
        <div className="border border-[#EF4444]/60 bg-[#EF4444]/10 p-4 font-mono text-xs text-[#EF4444] flex items-center gap-2.5">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {report && style && (
        <>
          {/* Telemetry Verdict Banner */}
          <section className={`border ${style.border} bg-[#0E1116] p-4 space-y-3`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 border font-mono text-[11px] font-semibold uppercase tracking-wider ${style.bg} ${style.text} ${style.border}`}
                >
                  {report.overallVerdict === 'CLEAR_SIGNED' ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : (
                    <ShieldCheck className="w-3.5 h-3.5" />
                  )}
                  {style.label}
                </span>
                <span className="font-mono text-[11px] text-[#9AA3AF] uppercase">
                  {report.cluster} · {report.messageVersion.toUpperCase()} ·{' '}
                  {report.txStatus}
                </span>
                {report.slot !== null && (
                  <span className="font-mono text-[11px] text-[#8792A1]">
                    SLOT {report.slot.toLocaleString()}
                  </span>
                )}
              </div>

              <a
                href={report.explorerUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-[#252D39] bg-[#090B0E] hover:border-[#22C55E]/60 font-mono text-[11px] text-[#D7DCE2] hover:text-[#22C55E]"
              >
                Solana Explorer
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <p className="font-mono text-xs text-[#D7DCE2] leading-relaxed">
              {report.summaryLine}
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1 font-mono text-[11px]">
              <div className="border border-[#1E2530] bg-[#090B0E] px-3 py-2">
                <div className="text-[9px] uppercase text-[#8792A1]">INSTRUCTIONS</div>
                <div className="text-sm font-semibold text-[#F3F4F0]">
                  {report.instructionCount}
                </div>
              </div>
              <div className="border border-[#1E2530] bg-[#090B0E] px-3 py-2">
                <div className="text-[9px] uppercase text-[#8792A1]">CLEAR SIGNED</div>
                <div className="text-sm font-semibold text-[#22C55E]">
                  {report.clearSignedCount}
                </div>
              </div>
              <div className="border border-[#1E2530] bg-[#090B0E] px-3 py-2">
                <div className="text-[9px] uppercase text-[#8792A1]">BLIND EXPOSURE</div>
                <div className="text-sm font-semibold text-[#F59E0B]">
                  {report.blindSigningCount}
                </div>
              </div>
              <div className="border border-[#1E2530] bg-[#090B0E] px-3 py-2">
                <div className="text-[9px] uppercase text-[#8792A1]">GUARDED ALERTS</div>
                <div className="text-sm font-semibold text-[#EF4444]">
                  {report.guardedCount}
                </div>
              </div>
              <div className="border border-[#1E2530] bg-[#090B0E] px-3 py-2 col-span-2 sm:col-span-1">
                <div className="text-[9px] uppercase text-[#8792A1]">SIGNERS / ALTS</div>
                <div className="text-sm font-semibold text-[#F3F4F0]">
                  {report.signerCount} / {report.addressTableLookupCount}
                </div>
              </div>
            </div>
          </section>

          {/* Per-Instruction Inspection Cards */}
          <div className="space-y-4">
            {report.instructions.map((ix) => (
              <InstructionInspectCard key={ix.index} ix={ix} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
