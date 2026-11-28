'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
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
import { LanguageToggle, useLocale } from '@/lib/i18n';
import { SigningDiffView } from './SigningDiffView';
import { BlindSpotLab } from './BlindSpotLab';
import { FlowCollapseView } from './FlowCollapseView';
import { PrMarkdownSlideOver, PrReportDrawer } from './PrReportDrawer';
import { LiveChainView } from './LiveChainView';
import { ScrollExpandMedia } from './ui/scroll-expansion-hero';

export type StudioTab = 'inspector' | 'lab' | 'srfc41' | 'live' | 'custom';

const NAV_TABS: Array<{
  id: StudioTab;
  label: string;
  labelTr: string;
  shortLabel: string;
  shortLabelTr: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'inspector',
    label: 'Signing Inspector',
    labelTr: 'İmza Denetleyici',
    shortLabel: 'Inspector',
    shortLabelTr: 'Denetle',
    icon: ScanLine,
  },
  {
    id: 'lab',
    label: 'Mutation Lab',
    labelTr: 'Mutasyon Lab',
    shortLabel: 'Mutate',
    shortLabelTr: 'Mutasyon',
    icon: FlaskConical,
  },
  {
    id: 'srfc41',
    label: 'sRFC 41 Flow',
    labelTr: 'sRFC 41 Akış',
    shortLabel: 'sRFC 41',
    shortLabelTr: 'sRFC 41',
    icon: GitMerge,
  },
  {
    id: 'live',
    label: 'Live Chain',
    labelTr: 'Canlı Zincir',
    shortLabel: 'Live Tx',
    shortLabelTr: 'Canlı Tx',
    icon: Radio,
  },
  {
    id: 'custom',
    label: 'IDL & PR Studio',
    labelTr: 'IDL & PR Stüdyo',
    shortLabel: 'IDL & PR',
    shortLabelTr: 'IDL & PR',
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
  const { locale } = useLocale();
  const isTr = locale === 'tr';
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

  const syncTabUrl = (tabId: StudioTab) => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (tabId === 'inspector') {
      url.searchParams.delete('tab');
    } else {
      url.searchParams.set('tab', tabId);
    }
    window.history.replaceState({}, '', url.toString());
  };

  const handleTabClick = (tabId: StudioTab) => {
    if (tabId === 'lab') {
      setLabInitialFlow('swap.exactIn');
      setLabInitialFaults(undefined);
    }
    setActiveTab(tabId);
    syncTabUrl(tabId);
  };

  const handleJumpToLab = (entry: PresetRunEntry) => {
    setLabInitialFlow(entry.report.flow);
    setLabInitialFaults(entry.descriptor.faults);
    setActiveTab('lab');
    syncTabUrl('lab');
  };

  return (
    <div className="min-h-screen bg-studio-canvas bg-grain flex flex-col relative">

      {/* Compact Scrollable Liquid Glass Instrument Bar */}
      <header className="relative z-30 px-4 sm:px-6 pt-4">
        <div className="max-w-6xl mx-auto liquid-glass-nav rounded-2xl overflow-hidden">
          <div className="px-4 py-2.5 min-h-[56px] flex items-center justify-between gap-3">
            {/* Brand Emblem + Back to Landing */}
            <div className="flex items-center gap-2.5 min-w-0">
              <Link
                href="/"
                title="Back to Landing Page"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full liquid-glass-pill font-sans text-xs font-medium text-[#CBD5E1] hover:text-white transition-colors shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{isTr ? 'Ana Sayfa' : 'Home'}</span>
              </Link>
              <div className="w-7 h-7 rounded-full liquid-glass-pill flex items-center justify-center shrink-0">
                <div className="w-2 h-2 rounded-full bg-[#30D158] shadow-[0_0_10px_rgba(48,209,88,0.85)]" />
              </div>
              <span className="font-display font-semibold tracking-[-0.02em] text-[15px] text-white truncate">
                IntentDiff
              </span>
            </div>

            {/* Desktop Spring-Animated Liquid Glass Mode Pills */}
            <nav
              aria-label="Studio Views"
              className="hidden lg:flex items-center p-1 rounded-full bg-black/45 border border-white/10"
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
                    className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-full font-sans text-xs font-medium transition-colors cursor-pointer ${
                      active ? 'text-white' : 'text-[#A1A1A6] hover:text-white'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="studio-active-tab"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-white/[0.14] border border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]"
                      />
                    )}
                    <Icon className="w-3.5 h-3.5 relative z-10" />
                    <span className="relative z-10">{isTr ? tab.labelTr : tab.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Right Telemetry: Devnet Contract Pill + Refresh */}
            <div className="flex items-center gap-2 shrink-0">
              {devnet && (
                <div className="hidden md:flex items-center rounded-full liquid-glass-pill px-3 py-1.5 gap-1.5 font-mono text-[11px]">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      devnet.deployed
                        ? 'bg-[#30D158] shadow-[0_0_8px_rgba(48,209,88,0.85)]'
                        : 'bg-amber-400'
                    }`}
                  />
                  <span className="text-white" title={devnet.programId}>
                    {truncateAddress(devnet.programId, 4, 4)}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopyProgram()}
                    aria-label="Copy program address"
                    className="text-[#A1A1A6] hover:text-white cursor-pointer transition-colors"
                  >
                    {copiedProgram ? (
                      <Check className="w-3 h-3 text-[#30D158]" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                  </button>
                  {devnet.explorerUrl && (
                    <a
                      href={devnet.explorerUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label="View Program on Solana Explorer"
                      className="text-[#A1A1A6] hover:text-white transition-colors"
                    >
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              )}

              <LanguageToggle variant="studio" />

              <button
                type="button"
                onClick={() => void fetchPresets()}
                disabled={loading}
                aria-label="Re-run live verification engine"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full liquid-glass-pill hover:border-white/30 font-sans text-xs font-medium text-[#E5E5EA] hover:text-white cursor-pointer transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">{isTr ? 'Yenile' : 'Re-run'}</span>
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
                  className={`min-h-11 py-2.5 px-1 text-center font-sans text-[11px] font-medium border-r border-white/10 last:border-r-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-white/[0.12] text-white border-b-2 border-b-emerald-400'
                      : 'bg-transparent text-[#94A3B8]'
                  }`}
                >
                  <span className="truncate block">
                    {isTr ? tab.shortLabelTr : tab.shortLabel}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content Stage */}
      <main className="relative z-10 flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-7">
        {error && (
          <div className="mb-6 rounded-2xl border border-red-400/50 bg-red-500/10 p-4 font-mono text-xs text-red-200 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => void fetchPresets()}
              className="px-3.5 py-1.5 rounded-full border border-red-400/50 bg-red-500/15 hover:bg-red-500/25 cursor-pointer shrink-0 text-red-200"
            >
              Retry
            </button>
          </div>
        )}

        {loading && presets.length === 0 ? (
          <div className="liquid-glass-studio rounded-3xl p-16 flex flex-col items-center justify-center gap-3 text-center">
            <Loader2 className="w-6 h-6 text-emerald-400 animate-spin" />
            <div className="font-display font-semibold text-base text-white">
              Running Live Codama Verification Engine…
            </div>
            <div className="font-mono text-xs text-[#94A3B8]">
              Executing @solana/kit message decoders + {engineLabel} across all 5 presets
            </div>
          </div>
        ) : (
          <ScrollExpandMedia
            compact
            initialWidthPct={95}
            title={
              activeTab === 'inspector'
                ? isTr
                  ? 'İmza Denetleyici'
                  : 'Signing Inspector'
                : activeTab === 'lab'
                  ? isTr
                    ? 'Mutasyon Lab'
                    : 'Mutation Lab'
                  : activeTab === 'srfc41'
                    ? isTr
                      ? 'sRFC 41 Akış'
                      : 'sRFC 41 Flow'
                    : activeTab === 'live'
                      ? isTr
                        ? 'Canlı Zincir'
                        : 'Live Chain'
                      : isTr
                        ? 'IDL Stüdyo'
                        : 'IDL Studio'
            }
            mediaContent={
              <div className="p-4 sm:p-6 bg-[#0B0B10]/85">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeTab}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  >
                    {activeTab === 'inspector' && (
                      <SigningDiffView
                        presets={presets}
                        selectedPresetId={selectedPresetId}
                        onSelectPreset={setSelectedPresetId}
                        onOpenPrMarkdown={(entry) => setDrawerEntry(entry)}
                        onJumpToMutationLab={handleJumpToLab}
                      />
                    )}

                    {activeTab === 'lab' && (
                      <BlindSpotLab
                        key={`${labInitialFlow}-${JSON.stringify(labInitialFaults ?? {})}`}
                        initialFlow={labInitialFlow}
                        initialFaults={labInitialFaults}
                      />
                    )}

                    {activeTab === 'srfc41' && <FlowCollapseView />}

                    {activeTab === 'live' && <LiveChainView devnet={devnet} />}

                    {activeTab === 'custom' && <PrReportDrawer />}
                  </motion.div>
                </AnimatePresence>
              </div>
            }
          />
        )}
      </main>

      {/* Subtle Glass Footer */}
      <footer className="relative z-10 border-t border-white/[0.08] bg-black/50 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 font-mono text-xs text-[#6E6E73]">
          <div className="flex items-center gap-2 text-[#A1A1A6]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#30D158] shrink-0" />
            <span>
              {isTr ? 'Canlı motor:' : 'Live engine:'}{' '}
              <span className="text-white">{engineLabel}</span>
            </span>
          </div>
          <div className="text-xs text-[#8E8E93]">
            {isTr
              ? 'Donanım önizlemeleri gerçek Codama çıktısıyla çalışan interaktif simülasyonlardır.'
              : 'Hardware previews are interactive simulations powered by live Codama output.'}
          </div>
        </div>
      </footer>

      {/* Slide-Over GitHub PR Markdown Viewer */}
      <PrMarkdownSlideOver entry={drawerEntry} onClose={() => setDrawerEntry(null)} />
    </div>
  );
}
