import type {
  CheckStatus,
  IntentDiffReport,
  MutationStatus,
} from './types.js';

function normalizeReports(
  input: IntentDiffReport | IntentDiffReport[],
): IntentDiffReport[] {
  return Array.isArray(input) ? input : [input];
}

function statusEmoji(status: CheckStatus | MutationStatus): string {
  switch (status) {
    case 'PASS':
    case 'VISIBLE_CHANGE':
      return 'PASS';
    case 'FAIL':
      return 'FAIL';
    case 'BLIND_SPOT':
      return 'BLIND_SPOT';
    case 'UNVERIFIABLE':
      return 'UNVERIFIABLE';
  }
}

function mdBadge(status: CheckStatus | MutationStatus): string {
  switch (status) {
    case 'PASS':
      return '✅ PASS';
    case 'VISIBLE_CHANGE':
      return '✅ VISIBLE_CHANGE';
    case 'FAIL':
      return '❌ FAIL';
    case 'BLIND_SPOT':
      return '🚨 BLIND_SPOT';
    case 'UNVERIFIABLE':
      return '⚠️ UNVERIFIABLE';
  }
}

function escapeMdCell(value: string | null | undefined): string {
  if (value === null || value === undefined) {
    return '`null`';
  }
  return value.replace(/\|/g, '\\|').replace(/\n/g, ' ');
}

/**
 * Formats one or more IntentDiffReport objects for terminal output.
 */
export function formatTerminal(
  input: IntentDiffReport | IntentDiffReport[],
): string {
  const reports = normalizeReports(input);
  const lines: string[] = [];

  lines.push('================================================================');
  lines.push(' IntentDiff Studio — Solana Clear Signing Conformance Report');
  lines.push('================================================================');

  for (const r of reports) {
    lines.push('');
    lines.push(`[${statusEmoji(r.overallStatus)}] ${r.scenarioTitle} (${r.scenarioId})`);
    lines.push(`  Flow:          ${r.flow}`);
    lines.push(`  Message Layer: ${r.messageLayer.status}${r.messageLayer.errorCode ? ` (${r.messageLayer.errorCode})` : ''}`);
    lines.push(`  Preview Layer: ${r.previewLayer.status}${r.previewLayer.errorCode ? ` (${r.previewLayer.errorCode})` : ''}`);
    lines.push(
      `  Mutations:     ${r.mutations.executed ? `${r.mutations.status} (blind spots: ${r.mutations.blindSpotCount}, probes: ${r.mutations.findings.length})` : 'not run'}`,
    );
    lines.push(`  Summary:       ${r.summaryLine}`);

    if (r.messageLayer.comparisons.length > 0) {
      lines.push('  -- Message Comparisons --');
      for (const c of r.messageLayer.comparisons) {
        lines.push(
          `    [${c.status}] ${c.label}: expected="${c.expected}" actual="${c.actual ?? 'null'}"${c.reason ? ` — ${c.reason}` : ''}`,
        );
      }
    }

    if (r.previewLayer.preview) {
      lines.push(`  -- Codama Preview (${r.previewLayer.preview.engine}) --`);
      if (r.previewLayer.preview.interpolatedIntent) {
        lines.push(`    Intent: ${r.previewLayer.preview.interpolatedIntent}`);
      }
      for (const f of r.previewLayer.preview.fields) {
        lines.push(`    Field:  ${f.label} = ${f.value}`);
      }
    }

    if (r.previewLayer.comparisons.length > 0) {
      lines.push('  -- Preview Comparisons --');
      for (const c of r.previewLayer.comparisons) {
        lines.push(
          `    [${c.status}] ${c.label}: expected="${c.expected}" actual="${c.actual ?? 'null'}"${c.reason ? ` — ${c.reason}` : ''}`,
        );
      }
    }

    if (r.mutations.executed && r.mutations.findings.length > 0) {
      lines.push('  -- Blind-Spot Mutation Findings --');
      for (const m of r.mutations.findings) {
        lines.push(
          `    [${m.status}] ${m.targetField} (${m.mutationDescription}): msgChanged=${String(m.messageChanged)} preview: "${m.baselinePreviewValue ?? 'null'}" -> "${m.mutatedPreviewValue ?? 'null'}"`,
        );
        if (m.status !== 'VISIBLE_CHANGE') {
          lines.push(`      Note: ${m.explanation}`);
        }
      }
    }
  }

  const passed = reports.filter((r) => r.overallStatus === 'PASS').length;
  const failed = reports.filter((r) => r.overallStatus === 'FAIL').length;
  const unverifiable = reports.filter(
    (r) => r.overallStatus === 'UNVERIFIABLE',
  ).length;

  lines.push('');
  lines.push('----------------------------------------------------------------');
  lines.push(
    `Totals: ${reports.length} scenario(s) | ${passed} PASS | ${failed} FAIL | ${unverifiable} UNVERIFIABLE`,
  );
  lines.push('----------------------------------------------------------------');

  return lines.join('\n');
}

/**
 * Serializes one or more IntentDiffReport objects as formatted JSON.
 */
export function formatJson(
  input: IntentDiffReport | IntentDiffReport[],
): string {
  return JSON.stringify(input, null, 2);
}

/**
 * Formats one or more IntentDiffReport objects as GitHub PR / GITHUB_STEP_SUMMARY Markdown.
 */
export function formatMarkdown(
  input: IntentDiffReport | IntentDiffReport[],
): string {
  const reports = normalizeReports(input);
  const allPass = reports.every((r) => r.overallStatus === 'PASS');
  const hasFail = reports.some((r) => r.overallStatus === 'FAIL');
  const headlineStatus = allPass
    ? '✅ All Clear Signing Checks Passed'
    : hasFail
      ? '❌ Clear Signing Conformance / Blind-Spot Failure Detected'
      : '⚠️ Unverifiable Transaction Layout Detected';

  const lines: string[] = [];
  lines.push(`## IntentDiff Studio — ${headlineStatus}`);
  lines.push('');
  lines.push(
    '| Scenario | Flow | Message Layer | Preview Layer | Mutations | Overall |',
  );
  lines.push('| --- | --- | --- | --- | --- | --- |');

  for (const r of reports) {
    const mutCell = r.mutations.executed
      ? `${mdBadge(r.mutations.status)} (${r.mutations.blindSpotCount} blind spot${r.mutations.blindSpotCount === 1 ? '' : 's'})`
      : '—';
    lines.push(
      `| **${escapeMdCell(r.scenarioTitle)}** (\`${escapeMdCell(r.scenarioId)}\`) | \`${r.flow}\` | ${mdBadge(r.messageLayer.status)} | ${mdBadge(r.previewLayer.status)} | ${mutCell} | ${mdBadge(r.overallStatus)} |`,
    );
  }

  for (const r of reports) {
    lines.push('');
    lines.push(`### ${mdBadge(r.overallStatus)} ${r.scenarioTitle} (\`${r.scenarioId}\`)`);
    lines.push('');
    lines.push(`> ${r.summaryLine}`);
    lines.push('');

    if (
      r.messageLayer.comparisons.length > 0 ||
      r.previewLayer.comparisons.length > 0
    ) {
      lines.push('| Layer | Field | Expected | Actual | Status | Details |');
      lines.push('| --- | --- | --- | --- | --- | --- |');
      for (const c of r.messageLayer.comparisons) {
        lines.push(
          `| Message | ${escapeMdCell(c.label)} | ${escapeMdCell(c.expected)} | ${escapeMdCell(c.actual)} | ${mdBadge(c.status)} | ${escapeMdCell(c.reason ?? '')} |`,
        );
      }
      for (const c of r.previewLayer.comparisons) {
        lines.push(
          `| Preview | ${escapeMdCell(c.label)} | ${escapeMdCell(c.expected)} | ${escapeMdCell(c.actual)} | ${mdBadge(c.status)} | ${escapeMdCell(c.reason ?? '')} |`,
        );
      }
      lines.push('');
    }

    if (r.previewLayer.preview) {
      lines.push(
        `**Codama Clear Signing Preview** (\`${r.previewLayer.preview.engine}\`):`,
      );
      if (r.previewLayer.preview.interpolatedIntent) {
        lines.push(`- **Intent:** \`${r.previewLayer.preview.interpolatedIntent}\``);
      }
      for (const f of r.previewLayer.preview.fields) {
        lines.push(`- **${f.label}:** \`${f.value}\``);
      }
      lines.push('');
    }

    if (r.mutations.executed && r.mutations.findings.length > 0) {
      lines.push('**Blind-Spot Mutation Matrix (`--mutate`):**');
      lines.push('');
      lines.push(
        '| Target | Mutation | Tx Changed | Baseline Preview | Mutated Preview | Status |',
      );
      lines.push('| --- | --- | --- | --- | --- | --- |');
      for (const m of r.mutations.findings) {
        lines.push(
          `| \`${m.targetField}\` | ${escapeMdCell(m.mutationDescription)} | ${m.messageChanged ? 'Yes' : 'No'} | ${escapeMdCell(m.baselinePreviewValue)} | ${escapeMdCell(m.mutatedPreviewValue)} | ${mdBadge(m.status)} |`,
        );
      }
      lines.push('');
    }
  }

  lines.push('---');
  lines.push(
    '_Scope note: IntentDiff verifies unsigned Solana transaction messages (`@solana/kit`) and the sRFC 39 / Codama Clear Signing standard layer (`@codama/dynamic-instructions@1.0.0`), not physical hardware wallet firmware or third-party wallet UIs._',
  );

  return lines.join('\n');
}
