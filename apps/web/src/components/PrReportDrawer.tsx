'use client';

import React, { useCallback, useEffect, useState } from 'react';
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

    // Markdown table detection
    if (line.trim().startsWith('|') && i + 1 < lines.length && lines[i + 1].trim().startsWith('|')) {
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
        <div key={`tbl-${i}`} className="overflow-x-auto my-3 border border-[#202630]">
          <table className="w-full text-left border-collapse font-mono text-[11px]">
            <thead>
              <tr className="bg-[#12161E] border-b border-[#202630] text-[#9AA3AF]">
                {headers.map((h, idx) => (
                  <th key={idx} className="px-2.5 py-2 font-semibold whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A2029]">
              {bodyRows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-[#10141B]">
                  {row.map((cell, cIdx) => {
                    const isFail = /FAIL|BLIND_SPOT|❌|🚨/.test(cell);
                    const isPass = /PASS|VISIBLE_CHANGE|✅/.test(cell);
                    const isWarn = /UNVERIFIABLE|⚠️/.test(cell);
                    return (
                      <td
                        key={cIdx}
                        className={`px-2.5 py-2 break-words ${
                          isFail
                            ? 'text-[#EF4444]'
                            : isPass
                              ? 'text-[#22C55E]'
                              : isWarn
                                ? 'text-[#F59E0B]'
                                : 'text-[#D7DCE2]'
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
        <h4 key={i} className="font-display font-bold text-sm text-[#F3F4F0] mt-4 mb-1.5">
          {line.slice(4)}
        </h4>,
      );
    } else if (line.startsWith('## ')) {
      elements.push(
        <h3
          key={i}
          className="font-display font-bold text-base text-[#F3F4F0] mt-3 mb-2 pb-1.5 border-b border-[#202630]"
        >
          {line.slice(3)}
        </h3>,
      );
    } else if (line.startsWith('# ')) {
      elements.push(
        <h2 key={i} className="font-display font-bold text-lg text-[#F3F4F0] mb-2">
          {line.slice(2)}
        </h2>,
      );
    } else if (line.startsWith('> ')) {
      elements.push(
        <blockquote
          key={i}
          className="border-l-2 border-[#22C55E]/60 pl-3 py-1 my-2 font-mono text-xs text-[#C8CFD8] bg-[#11151C]"
        >
          {line.slice(2)}
        </blockquote>,
      );
    } else if (line.startsWith('- ') || line.startsWith('* ')) {
      elements.push(
        <div key={i} className="flex items-start gap-2 font-mono text-xs text-[#C8CFD8] my-1">
          <span className="text-[#8792A1]">•</span>
          <span className="break-words">{line.slice(2).replace(/\*\*/g, '')}</span>
        </div>,
      );
    } else if (line.trim() === '---') {
      elements.push(<hr key={i} className="border-[#202630] my-3" />);
    } else if (line.trim().length > 0) {
      elements.push(
        <p key={i} className="font-sans text-xs text-[#C8CFD8] leading-relaxed my-1.5 break-words">
          {line.replace(/\*\*/g, '')}
        </p>,
      );
    }
    i++;
  }

  return <div>{elements}</div>;
}

/**
 * Slide-over drawer for inspecting any preset's GitHub PR Markdown from View 1.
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

  if (!entry) return null;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(entry.markdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="GitHub PR Markdown Report"
    >
      <div className="w-full max-w-2xl bg-[#0B0E13] border-l border-[#262F3D] h-full flex flex-col">
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#202630] bg-[#0F1319]">
          <div className="flex items-center gap-2 min-w-0">
            <GitPullRequest className="w-4 h-4 text-[#22C55E] shrink-0" />
            <div className="min-w-0">
              <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#8792A1]">
                GITHUB PR COMMENT ARTIFACT
              </div>
              <div className="font-display font-bold text-sm text-[#F3F4F0] truncate">
                {entry.descriptor.title || entry.label}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#22C55E]/40 bg-[#22C55E]/10 text-[#22C55E] font-mono text-xs cursor-pointer hover:bg-[#22C55E]/20"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy MD'}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close drawer"
              className="p-1.5 border border-[#252D39] text-[#9AA3AF] hover:text-[#F3F4F0] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="px-5 py-2.5 border-b border-[#202630] bg-[#090B0E] flex items-center justify-between">
          <span className="font-mono text-[10px] text-[#8792A1]">
            GENERATED BY @intentdiff/core formatMarkdown()
          </span>
          <div className="inline-flex border border-[#252D39]">
            <button
              type="button"
              onClick={() => setMode('rendered')}
              className={`px-2.5 py-1 font-mono text-[10px] uppercase cursor-pointer ${
                mode === 'rendered'
                  ? 'bg-[#1D2430] text-[#F3F4F0]'
                  : 'text-[#8792A1] hover:text-[#9AA3AF]'
              }`}
            >
              Rendered
            </button>
            <button
              type="button"
              onClick={() => setMode('raw')}
              className={`px-2.5 py-1 font-mono text-[10px] uppercase cursor-pointer ${
                mode === 'raw'
                  ? 'bg-[#1D2430] text-[#F3F4F0]'
                  : 'text-[#8792A1] hover:text-[#9AA3AF]'
              }`}
            >
              Raw Markdown
            </button>
          </div>
        </div>

        <div className="p-5 overflow-y-auto flex-1">
          {mode === 'rendered' ? (
            <div className="border border-[#202630] bg-[#0E1116] p-4">
              <MarkdownPreviewBlock markdown={entry.markdown} />
            </div>
          ) : (
            <pre className="border border-[#202630] bg-[#07090C] p-4 font-mono text-[11px] text-[#D7DCE2] whitespace-pre-wrap break-words leading-relaxed">
              {entry.markdown}
            </pre>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * View 4: Custom Codama IDL & Fixture Tester + Live GitHub PR Markdown Studio.
 */
export function PrReportDrawer() {
  const [flow, setFlow] = useState<FlowKind>('swap.exactIn');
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
          arg.display = { ...(arg.display ?? {}), kind: 'structFieldDisplayNode', skip: 'always' };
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
    <div className="space-y-5 animate-reveal">
      {/* Studio Header */}
      <section className="border border-[#202630] bg-[#0E1116] p-4 sm:p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[#8792A1]">
              <FileCode className="w-3.5 h-3.5 text-[#22C55E]" />
              CUSTOM CODAMA IDL &amp; FIXTURE TESTER // PR MARKDOWN STUDIO
            </div>
            <h2 className="font-display font-bold text-lg sm:text-xl text-[#F3F4F0]">
              Verify a Codama IDL and generate a PR report
            </h2>
            <p className="text-xs text-[#9AA3AF] max-w-2xl">
              Load a Swap or Stake Withdraw template, then edit its display metadata or fixture expectations.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void loadTemplate('swap.exactIn', true)}
              disabled={loadingTemplate}
              className={`px-3 py-1.5 border font-mono text-xs cursor-pointer ${
                flow === 'swap.exactIn'
                  ? 'border-[#F3F4F0]/60 bg-[#171D26] text-[#F3F4F0]'
                  : 'border-[#252D39] bg-[#0B0E13] text-[#9AA3AF] hover:text-[#F3F4F0]'
              }`}
            >
              Load Swap Template
            </button>
            <button
              type="button"
              onClick={() => void loadTemplate('stake.withdraw', true)}
              disabled={loadingTemplate}
              className={`px-3 py-1.5 border font-mono text-xs cursor-pointer ${
                flow === 'stake.withdraw'
                  ? 'border-[#F3F4F0]/60 bg-[#171D26] text-[#F3F4F0]'
                  : 'border-[#252D39] bg-[#0B0E13] text-[#9AA3AF] hover:text-[#F3F4F0]'
              }`}
            >
              Load Stake Template
            </button>
          </div>
        </div>
      </section>

      {error && (
        <div className="border border-[#EF4444]/60 bg-[#EF4444]/10 p-3.5 font-mono text-xs text-[#EF4444] flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span className="break-words">{error}</span>
        </div>
      )}

      {/* Two-Column Workbench: Editors Left, GitHub PR Markdown Right */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* LEFT: CUSTOM IDL & FIXTURE EDITORS */}
        <div className="lg:col-span-6 space-y-4">
          <div className="border border-[#202630] bg-[#0E1116]">
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-[#202630] bg-[#11151C]">
              <span className="font-mono text-xs font-semibold text-[#F3F4F0] flex items-center gap-1.5">
                <Code2 className="w-3.5 h-3.5 text-[#9AA3AF]" />
                CODAMA IDL JSON (sRFC 39 DISPLAY AST)
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => applyQuickIdlPatch('skip-minout')}
                  className="px-2 py-0.5 border border-[#EF4444]/40 bg-[#EF4444]/10 font-mono text-[10px] text-[#EF4444] hover:bg-[#EF4444]/20 cursor-pointer"
                >
                  + Inject skip:always
                </button>
                <button
                  type="button"
                  onClick={() => applyQuickIdlPatch('decimals-8')}
                  className="px-2 py-0.5 border border-[#F59E0B]/40 bg-[#F59E0B]/10 font-mono text-[10px] text-[#F59E0B] hover:bg-[#F59E0B]/20 cursor-pointer"
                >
                  + Decimals 9→8
                </button>
              </div>
            </div>
            <textarea
              aria-label="Custom Codama IDL JSON"
              value={idlText}
              onChange={(e) => setIdlText(e.target.value)}
              spellCheck={false}
              className="w-full h-72 bg-[#07090C] p-3.5 font-mono text-[11px] text-[#D7DCE2] leading-relaxed focus:outline-none resize-y"
            />
          </div>

          <div className="border border-[#202630] bg-[#0E1116]">
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#202630] bg-[#11151C]">
              <span className="font-mono text-xs font-semibold text-[#F3F4F0] flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-[#9AA3AF]" />
                SCENARIO FIXTURE JSON (INPUT + EXPECT)
              </span>
              <span className="font-mono text-[10px] text-[#8792A1]">
                idlPath IGNORED SERVER-SIDE
              </span>
            </div>
            <textarea
              aria-label="Custom Scenario Fixture JSON"
              value={fixtureText}
              onChange={(e) => setFixtureText(e.target.value)}
              spellCheck={false}
              className="w-full h-56 bg-[#07090C] p-3.5 font-mono text-[11px] text-[#D7DCE2] leading-relaxed focus:outline-none resize-y"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border border-[#202630] bg-[#0E1116] p-3.5">
            <label className="inline-flex items-center gap-2 font-mono text-xs text-[#9AA3AF] cursor-pointer">
              <input
                type="checkbox"
                checked={runMutations}
                onChange={(e) => setRunMutations(e.target.checked)}
                className="accent-[#22C55E]"
              />
              Include `--mutate` blind-spot sweep
            </label>
            <button
              type="button"
              onClick={() => void handleRunCustom()}
              disabled={running || loadingTemplate}
              className="inline-flex items-center gap-2 px-4 py-2 border border-[#22C55E] bg-[#22C55E]/15 hover:bg-[#22C55E]/25 text-[#22C55E] font-mono text-xs font-semibold uppercase tracking-wider cursor-pointer disabled:opacity-50"
            >
              {running ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
              Run Live Verification
            </button>
          </div>
        </div>

        {/* RIGHT: GITHUB PR MARKDOWN OUTPUT & COPY */}
        <div className="lg:col-span-6 border border-[#202630] bg-[#0E1116] flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[#202630] bg-[#11151C]">
            <div className="flex items-center gap-2">
              <GitPullRequest className="w-4 h-4 text-[#22C55E]" />
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F3F4F0]">
                GITHUB PR COMMENT PREVIEW
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex border border-[#252D39] bg-[#090B0E]">
                <button
                  type="button"
                  onClick={() => setMarkdownMode('rendered')}
                  className={`px-2 py-1 font-mono text-[10px] uppercase cursor-pointer ${
                    markdownMode === 'rendered'
                      ? 'bg-[#1D2430] text-[#F3F4F0]'
                      : 'text-[#8792A1]'
                  }`}
                >
                  Preview
                </button>
                <button
                  type="button"
                  onClick={() => setMarkdownMode('raw')}
                  className={`px-2 py-1 font-mono text-[10px] uppercase cursor-pointer ${
                    markdownMode === 'raw'
                      ? 'bg-[#1D2430] text-[#F3F4F0]'
                      : 'text-[#8792A1]'
                  }`}
                >
                  Raw MD
                </button>
              </div>
              <button
                type="button"
                disabled={!result?.markdown}
                onClick={() => void handleCopyMarkdown()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-[#22C55E]/40 bg-[#22C55E]/10 text-[#22C55E] font-mono text-[11px] cursor-pointer disabled:opacity-40"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>

          {report && verdictPalette && (
            <div className="px-4 py-3 border-b border-[#202630] bg-[#0B0E13] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {report.overallStatus === 'PASS' ? (
                  <ShieldCheck className="w-4 h-4 text-[#22C55E]" />
                ) : (
                  <ShieldAlert className="w-4 h-4 text-[#EF4444]" />
                )}
                <span
                  className={`font-mono text-xs font-semibold ${verdictPalette.text}`}
                >
                  {report.overallStatus} (EXIT {report.exitCode})
                </span>
              </div>
              <span className="font-mono text-[11px] text-[#9AA3AF] break-all">
                {report.summaryLine}
              </span>
            </div>
          )}

          <div className="p-4 flex-1 overflow-y-auto max-h-[600px]">
            {result?.markdown ? (
              markdownMode === 'rendered' ? (
                <MarkdownPreviewBlock markdown={result.markdown} />
              ) : (
                <pre className="bg-[#07090C] border border-[#1E2530] p-3.5 font-mono text-[11px] text-[#D7DCE2] whitespace-pre-wrap break-words leading-relaxed">
                  {result.markdown}
                </pre>
              )
            ) : (
              <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-center p-6 border border-dashed border-[#232B36] bg-[#090B0E]">
                <GitPullRequest className="w-6 h-6 text-[#8792A1] mb-2" />
                <div className="font-display font-semibold text-sm text-[#F3F4F0]">
                  Ready to Verify Custom IDL &amp; Fixture
                </div>
                <p className="font-mono text-[11px] text-[#9AA3AF] mt-1 max-w-sm">
                  Click &ldquo;Run Live Verification&rdquo; to execute your edited Codama IDL against{' '}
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
