'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Check,
  Code2,
  Copy,
  FileCode,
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
import { getStatusPalette } from '@/lib/format';

/**
 * Lightweight safe GitHub PR Markdown preview renderer (no dangerouslySetInnerHTML).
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
          className="overflow-x-auto my-3.5 rounded-2xl liquid-well"
        >
          <table className="w-full text-left border-collapse font-mono text-xs">
            <thead>
              <tr className="bg-white/[0.03] border-b border-white/[0.08] text-[#A1A1A6]">
                {headers.map((h, idx) => (
                  <th key={idx} className="px-3.5 py-2.5 font-semibold whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {bodyRows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-white/[0.025]">
                  {row.map((cell, cIdx) => {
                    const isFail = /FAIL|BLIND_SPOT|❌|🚨/.test(cell);
                    const isPass = /PASS|VISIBLE_CHANGE|✅/.test(cell);
                    const isWarn = /UNVERIFIABLE|⚠️/.test(cell);
                    return (
                      <td
                        key={cIdx}
                        className={`px-3.5 py-2.5 break-words ${
                          isFail
                            ? 'text-red-300'
                            : isPass
                              ? 'text-emerald-300'
                              : isWarn
                                ? 'text-amber-300'
                                : 'text-[#D1D1D6]'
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
        <h4 key={i} className="font-display font-semibold text-base text-white mt-4 mb-1.5">
          {line.slice(4)}
        </h4>,
      );
    } else if (line.startsWith('## ')) {
      elements.push(
        <h3
          key={i}
          className="font-display font-semibold text-lg text-white mt-4 mb-2 pb-1.5 border-b border-white/10"
        >
          {line.slice(3)}
        </h3>,
      );
    } else if (line.startsWith('# ')) {
      elements.push(
        <h2 key={i} className="font-display font-bold text-xl text-white mb-2">
          {line.slice(2)}
        </h2>,
      );
    } else if (line.startsWith('> ')) {
      elements.push(
        <blockquote
          key={i}
          className="rounded-r-xl border-l-2 border-emerald-400/60 pl-4 py-2 my-2.5 font-sans text-sm text-[#E5E5EA] bg-white/[0.03]"
        >
          {line.slice(2)}
        </blockquote>,
      );
    } else if (line.startsWith('- ') || line.startsWith('* ')) {
      elements.push(
        <div key={i} className="flex items-start gap-2 font-sans text-sm text-[#D1D1D6] my-1.5">
          <span className="text-[#A1A1A6]">•</span>
          <span className="break-words">{line.slice(2).replace(/\*\*/g, '')}</span>
        </div>,
      );
    } else if (line.trim() === '---') {
      elements.push(<hr key={i} className="border-white/10 my-3.5" />);
    } else if (line.trim().length > 0) {
      elements.push(
        <p key={i} className="font-sans text-sm text-[#D1D1D6] leading-relaxed my-2 break-words">
          {line.replace(/\*\*/g, '')}
        </p>,
      );
    }
    i++;
  }

  return <div>{elements}</div>;
}

/**
 * Liquid Glass Slide-over drawer for inspecting any preset's GitHub PR Markdown.
 */
export function PrMarkdownSlideOver({
  entry,
  onClose,
}: {
  entry: PresetRunEntry | null;
  onClose: () => void;
}) {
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
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="GitHub PR Markdown Report"
        >
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            className="w-full max-w-2xl liquid-glass-nav border-l border-white/15 h-full flex flex-col"
          >
            <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-white/10 bg-white/[0.02]">
              <div className="flex items-center gap-2.5 min-w-0">
                <GitPullRequest className="w-4 h-4 text-emerald-400 shrink-0" />
                <div className="min-w-0">
                  <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#A1A1A6]">
                    GitHub PR Comment Artifact
                  </div>
                  <div className="font-display font-semibold text-base text-white truncate">
                    {entry.descriptor.title || entry.label}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 text-emerald-200 font-sans text-xs font-medium cursor-pointer hover:bg-emerald-500/25 transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy MD'}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close drawer"
                  className="p-2 rounded-full liquid-glass-pill text-[#D1D1D6] hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="px-6 py-3 border-b border-white/[0.08] bg-black/30 flex items-center justify-between">
              <span className="font-mono text-xs text-[#A1A1A6]">
                @intentdiff/core formatMarkdown()
              </span>
              <div className="inline-flex p-0.5 rounded-full bg-black/50 border border-white/10">
                {(['rendered', 'raw'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMode(m)}
                    className={`px-3.5 py-1 rounded-full font-sans text-xs font-medium cursor-pointer transition-colors ${
                      mode === m
                        ? 'bg-white/15 text-white'
                        : 'text-[#A1A1A6] hover:text-white'
                    }`}
                  >
                    {m === 'rendered' ? 'Rendered' : 'Raw Markdown'}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-6 overflow-y-auto flex-1">
              {mode === 'rendered' ? (
                <div className="rounded-2xl liquid-well p-5">
                  <MarkdownPreviewBlock markdown={entry.markdown} />
                </div>
              ) : (
                <pre className="rounded-2xl liquid-well p-4 font-mono text-xs text-[#D1D1D6] whitespace-pre-wrap break-words leading-relaxed">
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
 * Uses a clean tabbed IDE editor on the left + live PR comment preview on the right.
 */
export function PrReportDrawer() {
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
      setError(`Invalid Codama IDL JSON: ${(err as Error).message}`);
      return;
    }

    try {
      parsedFixture = JSON.parse(fixtureText) as Record<string, unknown>;
    } catch (err) {
      setError(`Invalid Fixture JSON: ${(err as Error).message}`);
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
      setError((err as Error).message || 'Custom verification failed.');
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
      setError('Cannot apply quick patch: fix JSON syntax in IDL editor first.');
    }
  };

  const handleCopyMarkdown = async () => {
    if (!result?.markdown) return;
    await navigator.clipboard.writeText(result.markdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const report: IntentDiffReport | null = result?.report ?? null;
  const verdictPalette = report ? getStatusPalette(report.overallStatus) : null;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Studio Header */}
      <section className="liquid-glass rounded-[28px] p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.12em] text-emerald-400">
              <FileCode className="w-4 h-4" />
              IDL &amp; PR Markdown Studio
            </div>
            <h1 className="font-serif text-4xl sm:text-[46px] leading-[1.02] tracking-[-0.025em] text-white">
              IDL &amp; PR <em className="italic font-normal text-[#D3CFF4]">Studio</em>
            </h1>
            <p className="text-sm text-[#D1D1D6] max-w-2xl">
              Load a Swap or Stake template, inject an IDL bug with one click, and run live
              verification to see the exact GitHub PR comment generated by CI.
            </p>
          </div>

          <div className="inline-flex p-1 rounded-full bg-black/45 border border-white/10 shrink-0 self-start">
            <button
              type="button"
              onClick={() => void loadTemplate('swap.exactIn', true)}
              disabled={loadingTemplate}
              className={`px-4 py-2 rounded-full font-sans text-xs font-medium cursor-pointer transition-colors ${
                flow === 'swap.exactIn'
                  ? 'bg-white/15 text-white border border-white/15'
                  : 'text-[#A1A1A6] hover:text-white border border-transparent'
              }`}
            >
              Swap Template
            </button>
            <button
              type="button"
              onClick={() => void loadTemplate('stake.withdraw', true)}
              disabled={loadingTemplate}
              className={`px-4 py-2 rounded-full font-sans text-xs font-medium cursor-pointer transition-colors ${
                flow === 'stake.withdraw'
                  ? 'bg-white/15 text-white border border-white/15'
                  : 'text-[#A1A1A6] hover:text-white border border-transparent'
              }`}
            >
              Stake Template
            </button>
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-2xl border border-red-400/50 bg-red-500/10 p-4 font-sans text-sm text-red-200 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          <span className="break-words">{error}</span>
        </div>
      )}

      {/* Two-Column Clean macOS Window IDE Workbench */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* LEFT: MACOS WINDOW TABBED JSON EDITOR */}
        <div className="lg:col-span-6 liquid-glass-studio rounded-[26px] flex flex-col overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-b border-white/[0.08] bg-white/[0.025]">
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
                  Fixture
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => applyQuickIdlPatch('skip-minout')}
                className="px-3 py-1 rounded-full border border-red-400/40 bg-red-500/12 font-mono text-[11px] text-red-200 hover:bg-red-500/20 cursor-pointer transition-colors"
              >
                + skip:always
              </button>
              <button
                type="button"
                onClick={() => applyQuickIdlPatch('decimals-8')}
                className="px-3 py-1 rounded-full border border-amber-400/40 bg-amber-500/12 font-mono text-[11px] text-amber-200 hover:bg-amber-500/20 cursor-pointer transition-colors"
              >
                + Decimals 9→8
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
            className="w-full flex-1 min-h-[440px] bg-[#04060A]/85 p-5 font-mono text-[13px] text-[#E5E5EA] leading-relaxed focus:outline-none resize-none"
          />

          <div className="px-5 py-4 border-t border-white/[0.08] bg-white/[0.02] flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 font-sans text-xs text-[#D1D1D6] cursor-pointer">
              <input
                type="checkbox"
                checked={runMutations}
                onChange={(e) => setRunMutations(e.target.checked)}
                className="accent-emerald-400"
              />
              Include <code className="font-mono text-emerald-300">--mutate</code> sweep
            </label>
            <button
              type="button"
              onClick={() => void handleRunCustom()}
              disabled={running || loadingTemplate}
              className="liquid-btn-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-sans text-sm font-semibold cursor-pointer disabled:opacity-50"
            >
              {running ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Play className="w-4 h-4" />
              )}
              Run Live Verification
            </button>
          </div>
        </div>

        {/* RIGHT: GITHUB PR MARKDOWN OUTPUT & COPY */}
        <div className="lg:col-span-6 liquid-glass-studio rounded-[28px] flex flex-col overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-b border-white/[0.08] bg-white/[0.02]">
            <div className="flex items-center gap-2">
              <GitPullRequest className="w-4 h-4 text-emerald-400" />
              <span className="font-display font-semibold text-base text-white">
                GitHub PR Comment Preview
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex p-0.5 rounded-full bg-black/50 border border-white/10">
                {(['rendered', 'raw'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMarkdownMode(m)}
                    className={`px-3 py-1 rounded-full font-sans text-xs font-medium cursor-pointer transition-colors ${
                      markdownMode === m
                        ? 'bg-white/15 text-white'
                        : 'text-[#A1A1A6] hover:text-white'
                    }`}
                  >
                    {m === 'rendered' ? 'Preview' : 'Raw MD'}
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={!result?.markdown}
                onClick={() => void handleCopyMarkdown()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/12 text-emerald-200 font-sans text-xs font-medium cursor-pointer disabled:opacity-40 hover:bg-emerald-500/20 transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>

          {report && verdictPalette && (
            <div className="px-5 py-3.5 border-b border-white/[0.08] bg-black/35 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {report.overallStatus === 'PASS' ? (
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                ) : (
                  <ShieldAlert className="w-4 h-4 text-red-400" />
                )}
                <span className={`font-mono text-xs font-semibold ${verdictPalette.text}`}>
                  {report.overallStatus} (EXIT {report.exitCode})
                </span>
              </div>
              <span className="font-sans text-xs text-[#D1D1D6] break-all">
                {report.summaryLine}
              </span>
            </div>
          )}

          <div className="p-5 flex-1 overflow-y-auto max-h-[540px]">
            {result?.markdown ? (
              markdownMode === 'rendered' ? (
                <MarkdownPreviewBlock markdown={result.markdown} />
              ) : (
                <pre className="rounded-2xl liquid-well p-4 font-mono text-xs text-[#D1D1D6] whitespace-pre-wrap break-words leading-relaxed">
                  {result.markdown}
                </pre>
              )
            ) : (
              <div className="h-full min-h-[280px] rounded-2xl flex flex-col items-center justify-center text-center p-6 border border-dashed border-white/12 bg-black/30">
                <GitPullRequest className="w-6 h-6 text-[#A1A1A6] mb-2.5" />
                <div className="font-display font-semibold text-base text-white">
                  Ready to Verify Custom IDL &amp; Fixture
                </div>
                <p className="font-sans text-xs text-[#A1A1A6] mt-1.5 max-w-sm leading-relaxed">
                  Click &ldquo;Run Live Verification&rdquo; to execute your edited Codama IDL against
                  @intentdiff/core and preview the exact GitHub PR comment Markdown.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
