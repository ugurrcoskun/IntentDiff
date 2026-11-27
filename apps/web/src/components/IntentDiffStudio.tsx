'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  FileCode,
  FlaskConical,
  GitMerge,
  Loader2,
  Radio,
  RefreshCw,
  ScanLine,
  ShieldCheck,
} from 'lucide-react';
import type {
  DevnetDeploymentInfo,
  FaultInjection,
  FlowKind,
  PresetRunEntry,
  PresetsApiResponse,
} from '@/lib/types';
import { truncateAddress } from '@/lib/format';
import { SigningDiffView } from './SigningDiffView';
import { BlindSpotLab } from './BlindSpotLab';
import { FlowCollapseView } from './FlowCollapseView';
import { PrMarkdownSlideOver, PrReportDrawer } from './PrReportDrawer';
import { LiveChainView } from './LiveChainView';

export type StudioTab = 'inspector' | 'lab' | 'srfc41' | 'live' | 'custom';

const NAV_TABS: Array<{
  id: StudioTab;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'inspector',
    label: 'Signing Inspector',
    shortLabel: 'Inspector',
    icon: ScanLine,
  },
  {
    id: 'lab',
    label: 'Mutation Lab',
    shortLabel: 'Mutate',
    icon: FlaskConical,
  },
  {
    id: 'srfc41',
    label: 'sRFC 41 Flow',
    shortLabel: 'sRFC 41',
    icon: GitMerge,
  },
  {
    id: 'live',
    label: 'Live Chain',
    shortLabel: 'Live Tx',
    icon: Radio,
  },
  {
    id: 'custom',
    label: 'IDL & PR Studio',
    shortLabel: 'IDL & PR',
    icon: FileCode,
  },
];

interface IntentDiffStudioProps {
  initialData?: PresetsApiResponse | null;
  initialTab?: StudioTab;
}

export function IntentDiffStudio({
  initialData = null,
  initialTab = 'inspector',
}: IntentDiffStudioProps) {
  const [activeTab, setActiveTab] = useState<StudioTab>(initialTab);
  const [presets, setPresets] = useState<PresetRunEntry[]>(initialData?.presets ?? []);
  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    initialData?.presets[0]?.id ?? '',
  );
  const [devnet, setDevnet] = useState<DevnetDeploymentInfo | null>(
    initialData?.devnet ?? null,
  );
  const [engineLabel, setEngineLabel] = useState<string>(
    initialData?.engine ?? '@codama/dynamic-instructions@1.0.0',
  );
  const [loading, setLoading] = useState(!initialData);
  const [error, setError] = useState<string | null>(null);
  const [drawerEntry, setDrawerEntry] = useState<PresetRunEntry | null>(null);
  const [copiedProgram, setCopiedProgram] = useState(false);

  const [labInitialFlow, setLabInitialFlow] = useState<FlowKind>('swap.exactIn');
  const [labInitialFaults, setLabInitialFaults] = useState<FaultInjection | undefined>(
    undefined,
  );

  const fetchPresets = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/presets', { cache: 'no-store' });
      const json = (await res.json()) as PresetsApiResponse & { error?: string };
      if (!res.ok) {
        throw new Error(json.error ?? `Failed to load presets (${res.status})`);
      }
      setPresets(json.presets);
      setDevnet(json.devnet);
      setEngineLabel(json.engine);
      setSelectedPresetId((prev) =>
        json.presets.some((p) => p.id === prev) ? prev : (json.presets[0]?.id ?? ''),
      );
    } catch (err) {
      setError((err as Error).message || 'Could not reach /api/presets.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!initialData) {
      void fetchPresets();
    }
  }, [initialData, fetchPresets]);

  const handleCopyProgram = async () => {
    if (!devnet?.programId) return;
    await navigator.clipboard.writeText(devnet.programId);
    setCopiedProgram(true);
    setTimeout(() => setCopiedProgram(false), 1600);
  };

  const handleTabClick = (tabId: StudioTab) => {
    if (tabId === 'lab') {
      setLabInitialFlow('swap.exactIn');
      setLabInitialFaults(undefined);
    }
    setActiveTab(tabId);
  };

  const handleJumpToLab = (entry: PresetRunEntry) => {
    setLabInitialFlow(entry.report.flow);
    setLabInitialFaults(entry.descriptor.faults);
    setActiveTab('lab');
  };

  return (
    <div className="min-h-screen bg-oscilloscope-grid flex flex-col">
      {/* Top Floating Liquid Glass Instrument Bar */}
      <header className="sticky top-0 z-40 px-3 sm:px-6 pt-3">
        <div className="max-w-[1440px] mx-auto liquid-glass-nav rounded-2xl overflow-hidden">
          <div className="px-3.5 sm:px-5 h-14 flex items-center justify-between gap-3">
            {/* Brand Emblem + Back to Landing */}
            <div className="flex items-center gap-2.5 min-w-0">
              <Link
                href="/"
                title="Back to Landing Page"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full liquid-glass-pill font-mono text-[10px] uppercase tracking-wider text-[#A3B0C2] hover:text-white transition-colors shrink-0"
              >
                <ArrowLeft className="w-3 h-3" />
                <span className="hidden sm:inline">Home</span>
              </Link>
              <div className="w-7 h-7 rounded-full liquid-glass-pill flex items-center justify-center shrink-0 relative">
                <div className="w-2 h-2 rounded-full bg-[#22C55E] shadow-[0_0_10px_rgba(34,197,94,0.85)]" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-display font-extrabold tracking-tight text-sm sm:text-base text-[#F5F7FA] truncate">
                    INTENTDIFF
                  </span>
                  <span className="hidden xs:inline font-mono text-[10px] uppercase tracking-[0.14em] px-2 py-0.5 rounded-full border border-emerald-400/35 bg-emerald-400/12 text-emerald-300">
                    STUDIO
                  </span>
                </div>
              </div>
            </div>

            {/* Desktop Liquid Glass Mode Pills */}
            <nav
              aria-label="Studio Views"
              className="hidden lg:flex items-center p-1 rounded-full bg-black/40 border border-white/10"
            >
              {NAV_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => handleTabClick(tab.id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full font-mono text-[11px] transition-all cursor-pointer ${
                      active
                        ? 'bg-white/[0.13] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28)] border border-white/15'
                        : 'text-[#9BA6B8] hover:text-white border border-transparent'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Right Telemetry: Devnet Contract Pill + Refresh */}
            <div className="flex items-center gap-2 shrink-0">
              {devnet && (
                <div className="hidden md:flex items-center rounded-full liquid-glass-pill px-3 py-1 gap-2 font-mono text-[11px]">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      devnet.deployed ? 'bg-[#22C55E] shadow-[0_0_8px_rgba(34,197,94,0.9)]' : 'bg-[#F59E0B]'
                    }`}
                  />
                  <span className="text-[#9BA6B8] uppercase text-[10px]">
                    {devnet.deployed ? devnet.network : 'Local fixture'}
                  </span>
                  <span className="text-[#E2E8F0]" title={devnet.programId}>
                    {truncateAddress(devnet.programId, 5, 4)}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopyProgram()}
                    aria-label="Copy program address"
                    className="text-[#8792A1] hover:text-white cursor-pointer"
                  >
                    {copiedProgram ? (
                      <Check className="w-3 h-3 text-[#22C55E]" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                  </button>
                  {devnet.explorerUrl && <a
                    href={devnet.explorerUrl}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="View Program on Solana Explorer"
                    className="text-[#8792A1] hover:text-[#22C55E]"
                  >
                    <ExternalLink className="w-3 h-3" />
                  </a>}
                </div>
              )}

              <button
                type="button"
                onClick={() => void fetchPresets()}
                disabled={loading}
                aria-label="Re-run live verification engine"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full liquid-glass-pill hover:border-white/30 font-mono text-[11px] text-[#CBD5E1] hover:text-white cursor-pointer transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Re-run</span>
              </button>
            </div>
          </div>

          {/* Mobile / Tablet Navigation Bar */}
          <nav
            aria-label="Studio Views Mobile"
            className="lg:hidden grid grid-cols-5 border-t border-white/10"
          >
            {NAV_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => handleTabClick(tab.id)}
                  className={`min-h-11 py-2.5 px-1 text-center font-mono text-[10px] uppercase tracking-wider border-r border-white/10 last:border-r-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-white/[0.11] text-white border-b-2 border-b-[#22C55E]'
                      : 'bg-transparent text-[#9BA6B8]'
                  }`}
                >
                  <span className="truncate block">{tab.shortLabel}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content Stage */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-5 sm:py-6">
        {error && (
          <div className="mb-5 border border-[#EF4444]/60 bg-[#EF4444]/10 p-4 font-mono text-xs text-[#EF4444] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => void fetchPresets()}
              className="px-2.5 py-1 border border-[#EF4444]/60 hover:bg-[#EF4444]/20 cursor-pointer shrink-0"
            >
              Retry
            </button>
          </div>
        )}

        {activeTab === 'inspector' &&
          (loading && presets.length === 0 ? (
            <div className="border border-[#202630] bg-[#0E1116] p-12 flex flex-col items-center justify-center gap-3">
              <Loader2 className="w-6 h-6 text-[#22C55E] animate-spin" />
              <div className="font-mono text-xs text-[#9AA3AF]">
                Compiling unsigned Solana messages &amp; running Codama Clear Signing engine...
              </div>
            </div>
          ) : (
            <SigningDiffView
              presets={presets}
              selectedPresetId={selectedPresetId}
              onSelectPreset={setSelectedPresetId}
              onOpenPrMarkdown={setDrawerEntry}
              onJumpToMutationLab={handleJumpToLab}
            />
          ))}

        {activeTab === 'lab' && (
          <BlindSpotLab
            initialFlow={labInitialFlow}
            initialFaults={labInitialFaults}
          />
        )}

        {activeTab === 'srfc41' && <FlowCollapseView />}

        {activeTab === 'live' && <LiveChainView devnet={devnet} />}

        {activeTab === 'custom' && <PrReportDrawer />}
      </main>

      {/* Honest Scope Disclosure & Telemetry Footer */}
      <footer className="border-t border-[#202630] bg-[#0B0E12] mt-8">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-3 font-mono text-[11px] text-[#8792A1]">
          <div className="flex items-start gap-2 max-w-3xl">
            <ShieldCheck className="w-4 h-4 text-[#22C55E] shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              IntentDiff verifies unsigned Solana messages and Codama previews for pull requests.
              The confirmation screen is a mock. The flow demo illustrates the sRFC 41 proposal.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0 text-[10px]">
            <span className="px-2 py-0.5 border border-[#202630] bg-[#090B0E] text-[#9AA3AF]">
              ENGINE: {engineLabel}
            </span>
            {devnet?.explorerUrl && (
              <a
                href={devnet.explorerUrl}
                target="_blank"
                rel="noreferrer"
                className="md:hidden inline-flex items-center gap-1 px-2 py-0.5 border border-[#202630] bg-[#090B0E] text-[#9AA3AF] hover:text-[#22C55E]"
              >
                {devnet.network}: {truncateAddress(devnet.programId, 5, 4)}
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        </div>
      </footer>

      {/* Slide-over PR Markdown Inspector from View 1 */}
      <PrMarkdownSlideOver entry={drawerEntry} onClose={() => setDrawerEntry(null)} />
    </div>
  );
}
