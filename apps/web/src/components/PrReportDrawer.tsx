'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Check,
  Code2,
  Copy,
  FileText,
  GitPullRequest,
  Loader2,
  Play,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import type {
  AnalyzeApiResponse,
  FlowKind,
  IntentDiffReport,
  PresetRunEntry,
  TemplateBundleResponse,
} from '@/lib/types';
import { useLocale } from '@/lib/i18n';

/**
 * Lightweight safe GitHub PR Markdown preview renderer (Apple Light editorial styling).
 */
export function MarkdownPreviewBlock({ markdown }: { markdown: string }) {
  const lines = markdown.split('\n');
  const elements: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (
      line.trim().startsWith('|') &&
      i + 1 < lines.length &&
      lines[i + 1].trim().startsWith('|')
    ) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        tableLines.push(lines[i]);
        i++;
      }
      const parseRow = (row: string) =>
        row
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => c.trim());

      const headers = parseRow(tableLines[0]);
      const bodyRows = tableLines.slice(2).map(parseRow);

      elements.push(
        <div
          key={`tbl-${i}`}
          className="overflow-x-auto my-3.5 rounded-2xl border border-black/[0.08] bg-white"
        >
          <table className="w-full text-left border-collapse font-mono text-xs">
            <thead>
              <tr className="bg-black/[0.03] border-b border-black/[0.07] text-[#52525B]">
                {headers.map((h, idx) => (
                  <th key={idx} className="px-3.5 py-2.5 font-semibold whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.06]">
              {bodyRows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-black/[0.015]">
                  {row.map((cell, cIdx) => {
                    const isFail = /FAIL|BLIND_SPOT|❌|🚨/.test(cell);
                    const isPass = /PASS|VISIBLE_CHANGE|✅/.test(cell);
                    const isWarn = /UNVERIFIABLE|⚠️/.test(cell);
                    return (
                      <td
                        key={cIdx}
                        className={`px-3.5 py-2.5 break-words ${
                          isFail
                            ? 'text-red-600 font-semibold'
                            : isPass
                              ? 'text-emerald-700 font-semibold'
                              : isWarn
                                ? 'text-amber-700 font-semibold'
                                : 'text-[#27272A]'
                        }`}
                      >
                        {cell.replace(/`/g, '')}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    if (line.startsWith('### ')) {
      elements.push(
        <h4 key={i} className="font-display font-semibold text-base text-[#0A0A0D] mt-4 mb-1.5">
          {line.slice(4)}
        </h4>,
      );
    } else if (line.startsWith('## ')) {
      elements.push(
        <h3
          key={i}
          className="font-serif text-2xl text-[#0A0A0D] mt-4 mb-2 pb-1.5 border-b border-black/[0.08]"
        >
          {line.slice(3)}
        </h3>,
      );
    } else if (line.startsWith('# ')) {
      elements.push(
        <h2 key={i} className="font-serif text-3xl text-[#0A0A0D] mb-2">
          {line.slice(2)}
        </h2>,
      );
    } else if (line.startsWith('> ')) {
      elements.push(
        <blockquote
          key={i}
          className="rounded-r-xl border-l-2 border-emerald-500 pl-4 py-2 my-2.5 font-sans text-sm text-[#27272A] bg-black/[0.03]"
        >
          {line.slice(2)}
        </blockquote>,
      );
    } else if (line.startsWith('- ') || line.startsWith('* ')) {
      elements.push(
        <div key={i} className="flex items-start gap-2 font-sans text-sm text-[#27272A] my-1.5">
          <span className="text-[#71717A]">•</span>
          <span className="break-words">{line.slice(2).replace(/\*\*/g, '')}</span>
        </div>,
      );
    } else if (line.trim() === '---') {
      elements.push(<hr key={i} className="border-black/[0.08] my-3.5" />);
    } else if (line.trim().length > 0) {
      elements.push(
        <p key={i} className="font-sans text-sm text-[#3F3F46] leading-relaxed my-2 break-words">
          {line.replace(/\*\*/g, '')}
        </p>,
      );
    }
    i++;
  }

  return <div>{elements}</div>;
}

/**
 * Apple Light Liquid Glass Slide-over drawer for inspecting any preset's GitHub PR Markdown.
 */
export function PrMarkdownSlideOver({
  entry,
  onClose,
}: {
  entry: PresetRunEntry | null;
  onClose: () => void;
}) {
  const { locale } = useLocale();
  const isTr = locale === 'tr';
  const [copied, setCopied] = useState(false);
  const [mode, setMode] = useState<'rendered' | 'raw'>('rendered');

  const handleCopy = async () => {
    if (!entry) return;
    await navigator.clipboard.writeText(entry.markdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <AnimatePresence>
      {entry && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/35 backdrop-blur-sm flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={isTr ? 'GitHub PR Markdown Raporu' : 'GitHub PR Markdown Report'}
        >
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            className="w-full max-w-2xl bg-[#F8F8FA]/95 backdrop-blur-2xl border-l border-black/10 h-full flex flex-col text-[#0A0A0D] shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-black/[0.08] bg-white/80">
              <div className="flex items-center gap-2.5 min-w-0">
                <GitPullRequest className="w-4 h-4 text-emerald-600 shrink-0" />
                <div className="min-w-0">
                  <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#71717A]">
                    {isTr ? 'GitHub PR Yorum Çıktısı' : 'GitHub PR Comment Artifact'}
                  </div>
                  <div className="font-display font-semibold text-base text-[#0A0A0D] truncate">
                    {entry.descriptor.title || entry.label}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="apple-btn-ink inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl font-sans text-xs font-semibold cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied
                    ? isTr
                      ? 'Kopyalandı'
                      : 'Copied'
                    : isTr
                      ? 'MD Kopyala'
                      : 'Copy MD'}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={isTr ? 'Paneli kapat' : 'Close drawer'}
                  className="p-2 rounded-xl bg-black/[0.05] hover:bg-black/[0.1] text-[#3F3F46] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="px-6 py-3 border-b border-black/[0.06] bg-white/50 flex items-center justify-between">
              <span className="font-mono text-xs text-[#71717A]">
                @intentdiff/core formatMarkdown()
              </span>
              <div className="inline-flex p-0.5 rounded-xl bg-black/[0.05] border border-black/[0.07]">
                {(['rendered', 'raw'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMode(m)}
                    className={`px-3.5 py-1 rounded-lg font-sans text-xs font-medium cursor-pointer transition-colors ${
                      mode === m
                        ? 'bg-white text-[#0A0A0D] shadow-xs'
                        : 'text-[#52525B] hover:text-[#0A0A0D]'
                    }`}
                  >
                    {m === 'rendered'
                      ? isTr
                        ? 'Önizleme'
                        : 'Rendered'
                      : isTr
                        ? 'Ham Markdown'
                        : 'Raw Markdown'}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-6 overflow-y-auto flex-1">
              {mode === 'rendered' ? (
                <div className="rounded-2xl bg-white border border-black/[0.08] p-5">
                  <MarkdownPreviewBlock markdown={entry.markdown} />
                </div>
              ) : (
                <pre className="rounded-2xl bg-[#0A0A0D] p-5 font-mono text-xs text-[#E5E5EA] whitespace-pre-wrap break-words leading-relaxed">
                  {entry.markdown}
                </pre>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/**
 * Custom Codama IDL & Fixture Tester + Live GitHub PR Markdown Studio.
 */
export function PrReportDrawer() {
  const { locale } = useLocale();
  const isTr = locale === 'tr';
  const [flow, setFlow] = useState<FlowKind>('swap.exactIn');
  const [editorTab, setEditorTab] = useState<'idl' | 'fixture'>('idl');
  const [idlText, setIdlText] = useState('');
  const [fixtureText, setFixtureText] = useState('');
  const [runMutations, setRunMutations] = useState(true);
  const [loadingTemplate, setLoadingTemplate] = useState(false);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzeApiResponse | null>(null);
  const [markdownMode, setMarkdownMode] = useState<'rendered' | 'raw'>('rendered');
  const [copied, setCopied] = useState(false);

  const loadTemplate = useCallback(async (targetFlow: FlowKind, autoVerify = false) => {
    setLoadingTemplate(true);
    setError(null);
    try {
      const res = await fetch(`/api/analyze?template=${encodeURIComponent(targetFlow)}`);
      const json = (await res.json()) as TemplateBundleResponse & { error?: string };
      if (!res.ok) {
        throw new Error(json.error ?? `Failed to load template (${res.status})`);
      }
      setFlow(targetFlow);
      setIdlText(JSON.stringify(json.idl, null, 2));
      setFixtureText(JSON.stringify(json.fixture, null, 2));

      if (autoVerify) {
        const verifyRes = await fetch('/api/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            flow: targetFlow,
            customIdl: json.idl,
            customFixture: json.fixture,
            runMutations: true,
          }),
        });
        const verifyJson = (await verifyRes.json()) as AnalyzeApiResponse & { error?: string };
        if (verifyRes.ok) {
          setResult(verifyJson);
        }
      }
    } catch (err) {
      setError((err as Error).message || 'Could not load template bundle.');
    } finally {
      setLoadingTemplate(false);
    }
  }, []);

  useEffect(() => {
    void loadTemplate('swap.exactIn', true);
  }, [loadTemplate]);

  const handleRunCustom = async () => {
    setError(null);
    let parsedIdl: Record<string, unknown>;
    let parsedFixture: Record<string, unknown>;

    try {
      parsedIdl = JSON.parse(idlText) as Record<string, unknown>;
    } catch (err) {
      setError(
        isTr
          ? `Geçersiz Codama IDL JSON: ${(err as Error).message}`
          : `Invalid Codama IDL JSON: ${(err as Error).message}`,
      );
      return;
    }

    try {
      parsedFixture = JSON.parse(fixtureText) as Record<string, unknown>;
    } catch (err) {
      setError(
        isTr
          ? `Geçersiz Senaryo (Fixture) JSON: ${(err as Error).message}`
          : `Invalid Fixture JSON: ${(err as Error).message}`,
      );
      return;
    }

    setRunning(true);
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          flow,
          customIdl: parsedIdl,
          customFixture: parsedFixture,
          runMutations,
        }),
      });
      const json = (await res.json()) as AnalyzeApiResponse & { error?: string };
      if (!res.ok) {
        throw new Error(json.error ?? `Verification failed (${res.status})`);
      }
      setResult(json);
    } catch (err) {
      setError(
        (err as Error).message ||
          (isTr ? 'Özel doğrulama başarısız oldu.' : 'Custom verification failed.'),
      );
    } finally {
      setRunning(false);
    }
  };

  const applyQuickIdlPatch = (patch: 'skip-minout' | 'decimals-8') => {
    try {
      const parsed = JSON.parse(idlText) as {
        program?: {
          instructions?: Array<{
            name?: string;
            display?: { interpolatedIntent?: string };
            arguments?: Array<{
              name?: string;
              display?: Record<string, unknown>;
              type?: {
                display?: {
                  decimals?: { number?: number };
                };
              };
            }>;
          }>;
        };
      };
      const ix = parsed.program?.instructions?.[0];
      if (!ix) return;

      if (patch === 'skip-minout') {
        const arg = ix.arguments?.find(
          (a) => a.name === 'minAmountOut' || a.name === 'amount',
        );
        if (arg) {
          arg.display = {
            ...(arg.display ?? {}),
            kind: 'structFieldDisplayNode',
            skip: 'always',
          };
        }
        if (ix.display?.interpolatedIntent) {
          ix.display.interpolatedIntent = ix.display.interpolatedIntent
            .replace(/\s*for at least \$\{data\.minAmountOut\}/g, '')
            .replace(/\$\{data\.amount\}/g, 'tokens');
        }
      } else if (patch === 'decimals-8') {
        const arg = ix.arguments?.find(
          (a) => a.name === 'minAmountOut' || a.name === 'amount',
        );
        if (arg?.type?.display?.decimals) {
          arg.type.display.decimals.number = 8;
        }
      }

      setIdlText(JSON.stringify(parsed, null, 2));
      setEditorTab('idl');
      setError(null);
    } catch {
      setError(
        isTr
          ? 'Hızlı yama uygulanamadı: önce IDL editöründeki JSON sözdizimini düzeltin.'
          : 'Cannot apply quick patch: fix JSON syntax in IDL editor first.',
      );
    }
  };

  const handleCopyMarkdown = async () => {
    if (!result?.markdown) return;
    await navigator.clipboard.writeText(result.markdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const report: IntentDiffReport | null = result?.report ?? null;

  return (
    <div className="space-y-6">
      {/* Editorial Serif Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl sm:text-[46px] leading-[1.02] tracking-[-0.025em] text-[#0A0A0D]">
            IDL &amp; PR <em className="italic font-normal">{isTr ? 'Stüdyosu' : 'Studio'}</em>
          </h1>
          <p className="text-[15px] text-[#52525B] mt-1.5">
            {isTr
              ? 'Bir Codama IDL dosyasını düzenleyin, tek tıkla hata enjekte edin ve gerçek GitHub PR yorumunu önizleyin.'
              : 'Edit a Codama IDL, inject a bug with one click, and preview the exact GitHub PR comment.'}
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-black/[0.045] border border-black/[0.06] shrink-0 self-start">
          <button
            type="button"
            onClick={() => void loadTemplate('swap.exactIn', true)}
            disabled={loadingTemplate}
            className={`px-4 py-1.5 rounded-lg font-sans text-xs font-semibold cursor-pointer transition-colors ${
              flow === 'swap.exactIn'
                ? 'bg-white text-[#0A0A0D] shadow-xs'
                : 'text-[#52525B] hover:text-[#0A0A0D]'
            }`}
          >
            {isTr ? 'Takas Şablonu' : 'Swap Template'}
          </button>
          <button
            type="button"
            onClick={() => void loadTemplate('stake.withdraw', true)}
            disabled={loadingTemplate}
            className={`px-4 py-1.5 rounded-lg font-sans text-xs font-semibold cursor-pointer transition-colors ${
              flow === 'stake.withdraw'
                ? 'bg-white text-[#0A0A0D] shadow-xs'
                : 'text-[#52525B] hover:text-[#0A0A0D]'
            }`}
          >
            {isTr ? 'Stake Şablonu' : 'Stake Template'}
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 font-sans text-sm text-red-800 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          <span className="break-words">{error}</span>
        </div>
      )}

      {/* Two-Column macOS IDE + Crisp White PR Preview */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* LEFT: Dark macOS Code Editor Window (Crisp high contrast for JSON) */}
        <div className="lg:col-span-6 rounded-[26px] bg-[#0B0B0F] text-white overflow-hidden shadow-[0_24px_60px_-24px_rgba(0,0,0,0.38)] flex flex-col border border-black/15">
          <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-b border-white/10 bg-white/[0.03]">
            <div className="flex items-center gap-3">
              <div className="hidden sm:flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#FF5F56]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#FFBD2E]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#27C93F]" />
              </div>
              <div className="inline-flex p-0.5 rounded-xl bg-black/50 border border-white/10">
                <button
                  type="button"
                  onClick={() => setEditorTab('idl')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg font-sans text-xs font-medium cursor-pointer transition-colors ${
                    editorTab === 'idl'
                      ? 'bg-white/15 text-white'
                      : 'text-[#A1A1A6] hover:text-white'
                  }`}
                >
                  <Code2 className="w-3.5 h-3.5" />
                  Codama IDL
                </button>
                <button
                  type="button"
                  onClick={() => setEditorTab('fixture')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg font-sans text-xs font-medium cursor-pointer transition-colors ${
                    editorTab === 'fixture'
                      ? 'bg-white/15 text-white'
                      : 'text-[#A1A1A6] hover:text-white'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  {isTr ? 'Senaryo (Fixture)' : 'Fixture'}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => applyQuickIdlPatch('skip-minout')}
                className="px-2.5 py-1 rounded-lg border border-red-400/40 bg-red-500/15 font-mono text-[11px] text-red-200 hover:bg-red-500/25 cursor-pointer transition-colors"
              >
                + skip:always
              </button>
              <button
                type="button"
                onClick={() => applyQuickIdlPatch('decimals-8')}
                className="px-2.5 py-1 rounded-lg border border-amber-400/40 bg-amber-500/15 font-mono text-[11px] text-amber-200 hover:bg-amber-500/25 cursor-pointer transition-colors"
              >
                {isTr ? '+ Ondalık 9→8' : '+ Decimals 9→8'}
              </button>
            </div>
          </div>

          <textarea
            aria-label={editorTab === 'idl' ? 'Custom Codama IDL JSON' : 'Custom Scenario Fixture JSON'}
            value={editorTab === 'idl' ? idlText : fixtureText}
            onChange={(e) =>
              editorTab === 'idl' ? setIdlText(e.target.value) : setFixtureText(e.target.value)
            }
            spellCheck={false}
            className="w-full flex-1 min-h-[430px] bg-transparent p-5 font-mono text-[13px] text-[#E5E5EA] leading-relaxed focus:outline-none resize-none"
          />

          <div className="px-5 py-4 border-t border-white/10 bg-white/[0.03] flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 font-sans text-xs text-[#D1D1D6] cursor-pointer">
              <input
                type="checkbox"
                checked={runMutations}
                onChange={(e) => setRunMutations(e.target.checked)}
                className="accent-emerald-400"
              />
              {isTr ? (
                <>
                  <code className="font-mono text-emerald-300">--mutate</code> taramasını dahil et
                </>
              ) : (
                <>
                  Include <code className="font-mono text-emerald-300">--mutate</code> sweep
                </>
              )}
            </label>
            <button
              type="button"
              onClick={() => void handleRunCustom()}
              disabled={running || loadingTemplate}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#0A0A0D] hover:bg-white/90 font-sans text-xs font-semibold cursor-pointer disabled:opacity-50 transition-colors"
            >
              {running ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Play className="w-3.5 h-3.5 fill-current" />
              )}
              {isTr ? 'Canlı Doğrulamayı Çalıştır' : 'Run Live Verification'}
            </button>
          </div>
        </div>

        {/* RIGHT: Crisp Gallery-White GitHub PR Comment Preview */}
        <div className="lg:col-span-6 apple-glass-light rounded-[26px] flex flex-col overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-b border-black/[0.06] bg-white/60">
            <div className="flex items-center gap-2">
              <GitPullRequest className="w-4 h-4 text-emerald-600" />
              <span className="font-display font-semibold text-base text-[#0A0A0D]">
                {isTr ? 'GitHub PR Yorum Önizlemesi' : 'GitHub PR Comment Preview'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex p-0.5 rounded-xl bg-black/[0.05] border border-black/[0.07]">
                {(['rendered', 'raw'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMarkdownMode(m)}
                    className={`px-3 py-1 rounded-lg font-sans text-xs font-medium cursor-pointer transition-colors ${
                      markdownMode === m
                        ? 'bg-white text-[#0A0A0D] shadow-xs'
                        : 'text-[#52525B] hover:text-[#0A0A0D]'
                    }`}
                  >
                    {m === 'rendered'
                      ? isTr
                        ? 'Önizleme'
                        : 'Preview'
                      : isTr
                        ? 'Ham MD'
                        : 'Raw MD'}
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={!result?.markdown}
                onClick={() => void handleCopyMarkdown()}
                className="apple-btn-ink inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl font-sans text-xs font-semibold cursor-pointer disabled:opacity-40"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied
                  ? isTr
                    ? 'Kopyalandı'
                    : 'Copied'
                  : isTr
                    ? 'Kopyala'
                    : 'Copy'}
              </button>
            </div>
          </div>

          {report && (
            <div className="px-5 py-3.5 border-b border-black/[0.06] bg-white/40 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {report.overallStatus === 'PASS' ? (
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                ) : (
                  <ShieldAlert className="w-4 h-4 text-red-600" />
                )}
                <span
                  className={`font-mono text-xs font-semibold ${
                    report.overallStatus === 'PASS' ? 'text-emerald-700' : 'text-red-600'
                  }`}
                >
                  {report.overallStatus} (EXIT {report.exitCode})
                </span>
              </div>
              <span className="font-sans text-xs text-[#52525B] break-all">
                {report.summaryLine}
              </span>
            </div>
          )}

          <div className="p-5 flex-1 overflow-y-auto max-h-[540px]">
            {result?.markdown ? (
              markdownMode === 'rendered' ? (
                <MarkdownPreviewBlock markdown={result.markdown} />
              ) : (
                <pre className="rounded-2xl bg-[#0A0A0D] p-4 font-mono text-xs text-[#E5E5EA] whitespace-pre-wrap break-words leading-relaxed">
                  {result.markdown}
                </pre>
              )
            ) : (
              <div className="h-full min-h-[280px] rounded-2xl flex flex-col items-center justify-center text-center p-6 border border-dashed border-black/15 bg-white/50">
                <GitPullRequest className="w-6 h-6 text-[#71717A] mb-2.5" />
                <div className="font-display font-semibold text-base text-[#0A0A0D]">
                  {isTr
                    ? 'Özel IDL & Fixture Doğrulamaya Hazır'
                    : 'Ready to Verify Custom IDL & Fixture'}
                </div>
                <p className="font-sans text-xs text-[#52525B] mt-1.5 max-w-sm leading-relaxed">
                  {isTr
                    ? 'Düzenlediğiniz Codama IDL dosyasını @intentdiff/core motoruyla test etmek ve gerçek GitHub PR Markdown yorumunu görmek için “Canlı Doğrulamayı Çalıştır” butonuna tıklayın.'
                    : 'Click “Run Live Verification” to execute your edited Codama IDL against @intentdiff/core and preview the exact GitHub PR comment Markdown.'}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
