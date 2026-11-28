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
  badge: string;
  cluster: SolanaCluster;
  signature: string;
  note: string;
}

const DEFAULT_SAMPLES: CuratedTxSample[] = [
  {
    id: 'devnet-stake-live',
    label: 'Live Devnet Stake Tx (Clock Bug)',
    badge: 'GUARDED ALERT',
    cluster: 'devnet',
    signature:
      '3gKCgRVBhiLhFJjJsDiFSpYE4sEdX1FZbqzdPHTcAG3p8GDYsWEzpq5WdZuWMF5nRGYWEbgbEvZRyLJZgf6KQGPW',
    note: 'Real finalized Devnet transaction showing Deactivate + legacy 5-account Withdraw Clock layout guard.',
  },
];

function verdictStyle(verdict: LiveChainInspectionReport['overallVerdict']) {
  switch (verdict) {
    case 'CLEAR_SIGNED':
      return {
        border: 'border-emerald-400/45',
        bg: 'bg-emerald-500/12',
        text: 'text-emerald-300',
        label: 'CLEAR SIGNED',
      };
    case 'GUARDED_WARNING':
      return {
        border: 'border-red-400/55',
        bg: 'bg-red-500/14',
        text: 'text-red-300',
        label: 'GUARDED WARNING',
      };
    case 'PARTIAL_BLIND_SIGNING':
      return {
        border: 'border-amber-400/45',
        bg: 'bg-amber-500/12',
        text: 'text-amber-300',
        label: 'PARTIAL CLEAR SIGNING',
      };
    default:
      return {
        border: 'border-amber-400/45',
        bg: 'bg-amber-500/12',
        text: 'text-amber-300',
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
    ? 'border-emerald-400/45 bg-emerald-500/12 text-emerald-300'
    : isGuarded
      ? 'border-red-400/55 bg-red-500/15 text-red-300'
      : 'border-amber-400/45 bg-amber-500/12 text-amber-300';

  return (
    <div
      className={`liquid-glass-studio rounded-[28px] overflow-hidden ${
        isGuarded
          ? 'border-red-400/55'
          : isVerified
            ? 'border-emerald-400/35'
            : ''
      }`}
    >
      <div className="px-5 py-4 border-b border-white/[0.08] bg-white/[0.02] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="font-mono text-xs px-2.5 py-0.5 rounded-full border border-white/12 bg-black/40 text-[#D1D1D6]">
            IX #{String(ix.index + 1).padStart(2, '0')}
          </span>
          <span className="font-display font-semibold text-lg text-white truncate">
            {ix.programLabel}
          </span>
          <span
            title={ix.programAddress}
            className="font-mono text-xs text-[#A1A1A6] hidden sm:inline"
          >
            {truncateAddress(ix.programAddress, 8, 6)}
          </span>
        </div>
        <span
          className={`font-mono text-[11px] uppercase tracking-wider px-3 py-1 rounded-full border ${badgeTone}`}
        >
          {ix.clearSigningStatus.replace(/_/g, ' ')}
        </span>
      </div>

      <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Decoded Accounts & Collapsible Raw Data */}
        <div className="lg:col-span-7 space-y-4">
          {ix.warning && (
            <div
              className={`rounded-2xl px-4 py-3.5 border font-sans text-xs leading-relaxed flex items-start gap-2.5 ${
                isGuarded
                  ? 'border-red-400/50 bg-red-500/12 text-red-100'
                  : 'border-amber-400/40 bg-amber-500/[0.08] text-amber-100'
              }`}
            >
              {isGuarded ? (
                <AlertOctagon className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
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
            <div className="font-mono text-xs uppercase tracking-[0.12em] text-[#A1A1A6] mb-2">
              Accounts ({ix.accountCount})
            </div>
            <div className="rounded-2xl liquid-well divide-y divide-white/[0.06] max-h-64 overflow-y-auto">
              {ix.accounts.length > 0 ? (
                ix.accounts.map((acc) => (
                  <div
                    key={`${ix.index}-${acc.index}-${acc.address}`}
                    className="px-4 py-2.5 flex items-center justify-between gap-2 font-mono text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[#A1A1A6] shrink-0">[{acc.index}]</span>
                      <span title={acc.address} className="text-white truncate">
                        {acc.address}
                      </span>
                    </div>
                    <span
                      className={`text-[10px] uppercase tracking-wider px-2.5 py-0.5 rounded-full border shrink-0 ${
                        acc.role.includes('SIGNER')
                          ? 'border-amber-400/45 bg-amber-500/12 text-amber-300'
                          : 'border-white/10 bg-white/[0.04] text-[#A1A1A6]'
                      }`}
                    >
                      {acc.role}
                    </span>
                  </div>
                ))
              ) : (
                <div className="px-4 py-3 font-sans text-xs text-[#A1A1A6]">
                  No accounts referenced by this instruction.
                </div>
              )}
            </div>
          </div>

          <details className="rounded-2xl liquid-well group overflow-hidden">
            <summary className="px-4 py-3 flex items-center justify-between font-mono text-xs text-[#A1A1A6] hover:text-white cursor-pointer list-none">
              <span className="inline-flex items-center gap-2">
                <Binary className="w-3.5 h-3.5" />
                Instruction Data Hex ({ix.dataLength} bytes)
              </span>
              <span className="text-[11px] group-open:hidden">Show</span>
              <span className="text-[11px] hidden group-open:inline">Hide</span>
            </summary>
            <div className="px-4 pb-3.5 pt-2 border-t border-white/[0.06] font-mono text-xs text-[#D1D1D6] break-all">
              {ix.dataHex || '(empty)'}
            </div>
          </details>
        </div>

        {/* Right: Codama Clear Signing Preview */}
        <div className="lg:col-span-5">
          <WalletMockCard
            preview={ix.preview}
            status={isVerified ? 'PASS' : isGuarded ? 'FAIL' : 'UNVERIFIABLE'}
            errorMessage={ix.warning}
            deviceLabel="LIVE RPC · sRFC-39 RENDER"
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
            badge: 'CLEAR SIGNED',
            cluster: 'devnet' as SolanaCluster,
            signature: devnet.sampleSwapSignature,
            note: 'Real on-chain swap_exact_in (100 USDC → min 0.62 SOL) executed on our Devnet Anchor program.',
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

  const style = report ? verdictStyle(report.overallVerdict) : null;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header & Apple Spotlight Glass RPC Input Bar */}
      <section className="liquid-glass rounded-[28px] p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.12em] text-emerald-400">
              <Radio className="w-4 h-4" />
              Live Solana JSON-RPC Auditor
            </div>
            <h1 className="font-serif text-4xl sm:text-[46px] leading-[1.02] tracking-[-0.025em] text-white">
              Live <em className="italic font-normal text-[#D3CFF4]">Chain Auditor</em>
            </h1>
            <p className="text-sm text-[#D1D1D6] max-w-2xl">
              Fetches raw wire bytes via Solana RPC, decodes legacy/v0 messages with{' '}
              <code className="font-mono text-white">@solana/kit</code>, guards unsafe layouts, and
              renders live Codama Clear Signing previews.
            </p>
          </div>

          <div className="inline-flex p-1 rounded-full bg-black/50 border border-white/10 shrink-0 self-start">
            {(['devnet', 'mainnet-beta'] as SolanaCluster[]).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCluster(c)}
                className={`px-4 py-1.5 rounded-full font-sans text-xs font-medium cursor-pointer transition-colors ${
                  cluster === c
                    ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40'
                    : 'text-[#A1A1A6] hover:text-white border border-transparent'
                }`}
              >
                {c === 'mainnet-beta' ? 'Mainnet' : 'Devnet'}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#A1A1A6] absolute left-4.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={signature}
              onChange={(e) => setSignature(e.target.value)}
              placeholder="Paste Base58 Solana transaction signature..."
              aria-label="Solana transaction signature"
              className="w-full pl-12 pr-4 py-3.5 rounded-full bg-black/55 border border-white/15 focus:border-emerald-400/60 focus:outline-none font-mono text-[13px] text-white placeholder:text-[#6E6E73] transition-colors"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !signature.trim()}
            className="liquid-btn-primary inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full font-sans text-sm font-semibold cursor-pointer shrink-0 disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Globe className="w-4 h-4" />
            )}
            Inspect Live Tx
          </button>
        </form>

        {/* Rich 1-Click Real On-Chain Sample Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-1">
          {samples.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setCluster(s.cluster);
                setSignature(s.signature);
                void inspect(s.signature, s.cluster);
              }}
              className="text-left p-4 rounded-2xl border border-white/[0.09] bg-black/35 hover:border-emerald-400/45 hover:bg-white/[0.04] transition-all cursor-pointer group flex flex-col justify-between gap-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-display font-semibold text-base text-white group-hover:text-emerald-300 transition-colors">
                  {s.label}
                </span>
                <span
                  className={`font-mono text-[10px] uppercase px-2.5 py-0.5 rounded-full border shrink-0 ${
                    s.badge === 'CLEAR SIGNED'
                      ? 'border-emerald-400/40 bg-emerald-500/12 text-emerald-300'
                      : 'border-red-400/45 bg-red-500/12 text-red-300'
                  }`}
                >
                  {s.badge}
                </span>
              </div>
              <p className="font-sans text-xs text-[#A1A1A6] leading-relaxed">{s.note}</p>
              <div className="flex items-center justify-between font-mono text-xs text-[#6E6E73] pt-1">
                <span>{truncateAddress(s.signature, 10, 8)}</span>
                <span className="inline-flex items-center gap-1 text-emerald-300">
                  Run Live Audit <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {error && (
        <div className="rounded-2xl border border-red-400/50 bg-red-500/10 p-4 font-sans text-sm text-red-200 flex items-center gap-2.5">
          <ShieldAlert className="w-4 h-4 text-red-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {report && style && (
        <>
          {/* Telemetry Verdict Banner */}
          <section className={`liquid-glass rounded-[28px] border ${style.border} p-6 space-y-4`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 flex-wrap">
                <span
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full border font-mono text-xs font-semibold uppercase tracking-wider ${style.bg} ${style.text} ${style.border}`}
                >
                  {report.overallVerdict === 'CLEAR_SIGNED' ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <ShieldCheck className="w-4 h-4" />
                  )}
                  {style.label}
                </span>
                <span className="font-mono text-xs text-[#D1D1D6] uppercase">
                  {report.cluster} · {report.messageVersion.toUpperCase()} · {report.txStatus}
                </span>
                {report.slot !== null && (
                  <span className="font-mono text-xs text-[#A1A1A6]">
                    SLOT {report.slot.toLocaleString()}
                  </span>
                )}
              </div>

              <a
                href={report.explorerUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full liquid-glass-pill hover:border-emerald-400/45 font-sans text-xs font-medium text-white hover:text-emerald-300 transition-colors"
              >
                Solana Explorer
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <p className="font-sans text-sm text-[#E5E5EA] leading-relaxed">
              {report.summaryLine}
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-1 font-mono">
              <div className="rounded-2xl liquid-well px-4 py-3">
                <div className="text-[11px] uppercase text-[#A1A1A6]">Instructions</div>
                <div className="text-lg font-bold text-white mt-0.5">
                  {report.instructionCount}
                </div>
              </div>
              <div className="rounded-2xl liquid-well px-4 py-3">
                <div className="text-[11px] uppercase text-[#A1A1A6]">Clear Signed</div>
                <div className="text-lg font-bold text-emerald-300 mt-0.5">
                  {report.clearSignedCount}
                </div>
              </div>
              <div className="rounded-2xl liquid-well px-4 py-3">
                <div className="text-[11px] uppercase text-[#A1A1A6]">Blind Exposure</div>
                <div className="text-lg font-bold text-amber-300 mt-0.5">
                  {report.blindSigningCount}
                </div>
              </div>
              <div className="rounded-2xl liquid-well px-4 py-3">
                <div className="text-[11px] uppercase text-[#A1A1A6]">Guarded Alerts</div>
                <div className="text-lg font-bold text-red-300 mt-0.5">
                  {report.guardedCount}
                </div>
              </div>
              <div className="rounded-2xl liquid-well px-4 py-3 col-span-2 sm:col-span-1">
                <div className="text-[11px] uppercase text-[#A1A1A6]">Signers / ALTs</div>
                <div className="text-lg font-bold text-white mt-0.5">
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
