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
    label: 'Inspector',
    labelTr: 'Denetleyici',
    shortLabel: 'Inspector',
    shortLabelTr: 'Denetle',
    icon: ScanLine,
  },
  {
    id: 'lab',
    label: 'Mutation Lab',
    labelTr: 'Mutasyon',
    shortLabel: 'Mutate',
    shortLabelTr: 'Mutasyon',
    icon: FlaskConical,
  },
  {
    id: 'srfc41',
    label: 'sRFC 41',
    labelTr: 'sRFC 41',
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
    label: 'IDL & PR',
    labelTr: 'IDL & PR',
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
    <div className="min-h-screen bg-studio-light text-[#0A0A0D] flex flex-col relative">
      {/* Compact Non-Fixed Apple Soft-Mist Liquid Glass Top Bar */}
      <header className="relative z-30 px-4 sm:px-6 pt-4">
        <div className="max-w-6xl mx-auto apple-glass-light rounded-2xl overflow-hidden">
          <div className="px-4 py-2.5 min-h-[58px] flex items-center justify-between gap-3">
            {/* Brand + Back to Landing */}
            <div className="flex items-center gap-2.5 shrink-0">
              <Link
                href="/"
                title="Back to Landing Page"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/[0.05] hover:bg-black/[0.09] font-sans text-xs font-medium text-[#3F3F46] hover:text-[#0A0A0D] transition-colors shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{isTr ? 'Ana Sayfa' : 'Home'}</span>
              </Link>
              <div className="flex items-center gap-2 shrink-0">
                <span className="w-2 h-2 rounded-full bg-[#16A34A] shrink-0" />
                <span className="font-display font-bold tracking-[-0.025em] text-base text-[#0A0A0D] whitespace-nowrap">
                  IntentDiff
                </span>
              </div>
            </div>

            {/* Desktop Apple Segmented Mode Pills */}
            <nav
              aria-label="Studio Views"
              className="hidden lg:flex items-center p-1 rounded-xl bg-black/[0.045] border border-black/[0.06]"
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
                    className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-sans text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      active ? 'text-white' : 'text-[#52525B] hover:text-[#0A0A0D]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="studio-active-tab"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-lg bg-[#0A0A0D] shadow-sm"
                      />
                    )}
                    <Icon className="w-3.5 h-3.5 relative z-10 shrink-0" />
                    <span className="relative z-10">{isTr ? tab.labelTr : tab.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Right: Devnet Pill + TR/EN + Refresh */}
            <div className="flex items-center gap-2 shrink-0">
              {devnet && (
                <div className="hidden xl:flex items-center rounded-xl bg-black/[0.04] border border-black/[0.07] px-3 py-1.5 gap-1.5 font-mono text-xs">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      devnet.deployed ? 'bg-[#16A34A]' : 'bg-[#D97706]'
                    }`}
                  />
                  <span className="text-[#0A0A0D] font-medium" title={devnet.programId}>
                    {truncateAddress(devnet.programId, 4, 4)}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopyProgram()}
                    aria-label="Copy program address"
                    className="text-[#71717A] hover:text-[#0A0A0D] cursor-pointer transition-colors"
                  >
                    {copiedProgram ? (
                      <Check className="w-3 h-3 text-[#16A34A]" />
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
                      className="text-[#71717A] hover:text-[#0A0A0D] transition-colors"
                    >
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              )}

              <LanguageToggle variant="landing" />

              <button
                type="button"
                onClick={() => void fetchPresets()}
                disabled={loading}
                aria-label="Re-run live verification engine"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/85 hover:bg-white border border-black/[0.09] font-sans text-xs font-medium text-[#0A0A0D] cursor-pointer transition-colors shadow-xs whitespace-nowrap"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">{isTr ? 'Yenile' : 'Re-run'}</span>
              </button>
            </div>
          </div>

          {/* Mobile / Tablet Navigation Bar */}
          <nav
            aria-label="Studio Views Mobile"
            className="lg:hidden grid grid-cols-5 border-t border-black/[0.07]"
          >
            {NAV_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => handleTabClick(tab.id)}
                  className={`min-h-11 py-2.5 px-1 text-center font-sans text-xs font-medium border-r border-black/[0.06] last:border-r-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0A0A0D] text-white'
                      : 'bg-transparent text-[#52525B]'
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
      <main className="relative z-10 flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-7 sm:py-9">
        {error && (
          <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 font-sans text-sm text-red-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => void fetchPresets()}
              className="px-3.5 py-1.5 rounded-full bg-red-600 text-white text-xs font-medium cursor-pointer shrink-0"
            >
              {isTr ? 'Tekrar Dene' : 'Retry'}
            </button>
          </div>
        )}

        {loading && presets.length === 0 ? (
          <div className="apple-glass-light rounded-3xl p-16 flex flex-col items-center justify-center gap-3 text-center">
            <Loader2 className="w-6 h-6 text-[#0A0A0D] animate-spin" />
            <div className="font-serif text-2xl text-[#0A0A0D]">
              {isTr
                ? 'Canlı Codama Doğrulama Motoru Çalıştırılıyor…'
                : 'Running Live Codama Verification Engine…'}
            </div>
            <div className="font-mono text-xs text-[#71717A]">
              {isTr
                ? `@solana/kit mesaj çözücüleri + ${engineLabel} çalıştırılıyor`
                : `Executing @solana/kit message decoders + ${engineLabel}`}
            </div>
          </div>
        ) : (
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
        )}
      </main>

      {/* Clean Editorial Light Footer */}
      <footer className="relative z-10 border-t border-black/[0.07] bg-white/60 backdrop-blur-xl">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 font-mono text-xs text-[#71717A]">
          <div className="flex items-center gap-2 text-[#3F3F46]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
            <span>
              {isTr ? 'Canlı motor:' : 'Live engine:'}{' '}
              <span className="text-[#0A0A0D] font-medium">{engineLabel}</span>
            </span>
          </div>
          <div className="text-xs text-[#71717A]">
            {isTr
              ? 'Canlı Codama çıktısıyla çalışan interaktif donanım simülasyonları.'
              : 'Interactive hardware simulations powered by live Codama output.'}
          </div>
        </div>
      </footer>

      {/* Slide-Over GitHub PR Markdown Viewer */}
      <PrMarkdownSlideOver entry={drawerEntry} onClose={() => setDrawerEntry(null)} />
    </div>
  );
}
