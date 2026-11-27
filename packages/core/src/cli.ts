import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runPreset, runPresets } from './presets.js';
import { formatJson, formatMarkdown, formatTerminal } from './report.js';
import { inspectLiveTransaction } from './rpc-inspect.js';
import { ScenarioValidationError } from './scenario.js';
import type {
  IntentDiffReport,
  MessageVersion,
  SolanaCluster,
} from './types.js';
import { verifyScenarioFile } from './verify.js';

export type OutputFormat = 'terminal' | 'json' | 'markdown';

export interface CliIo {
  stdout: (text: string) => void;
  stderr: (text: string) => void;
  env?: NodeJS.ProcessEnv;
}

const BASELINE_FIXTURES = [
  'fixtures/swap-usdc-sol.json',
  'fixtures/stake-withdraw.json',
] as const;

const USAGE_TEXT = `IntentDiff Studio CLI — Solana Clear Signing Conformance & Blind-Spot Engine

Usage:
  tsx packages/core/src/cli.ts <fixture.json...> [--check] [--mutate] [--format terminal|json|markdown] [--out file]
  tsx packages/core/src/cli.ts --all [--check] [--mutate] [--format terminal|json|markdown] [--out file]
  tsx packages/core/src/cli.ts --preset <id|all> [--format terminal|json|markdown] [--out file]
  tsx packages/core/src/cli.ts --tx <signature> [--cluster devnet|mainnet-beta] [--format terminal|json]

Options:
  --check                  Verify user intent vs unsigned Solana message vs Codama preview (default)
  --mutate                 Run single-field blind-spot mutation probes
  --include-extra-signer   Include undeclared extra-signer probe during --mutate
  --all                    Run all baseline fixtures (swap-usdc-sol + stake-withdraw)
  --preset <id|all>        Run a live preset by ID or "all" for all 5 demo presets
  --tx <signature>         Fetch & audit a live Solana Devnet/Mainnet transaction via RPC
  --cluster <name>         Cluster for --tx: devnet (default) or mainnet-beta
  --format <fmt>           Output format: terminal (default), json, markdown
  --out <path>             Write formatted report to a file
  --v0                     Compile Solana messages as v0 (instead of legacy)
  -h, --help               Show this help text

Exit codes:
  0  All scenarios passed
  1  One or more scenarios FAILED, detected a BLIND_SPOT, or were UNVERIFIABLE
  2  Invalid CLI usage, unknown preset, malformed/invalid fixture, or runtime error
`;

interface ParsedArgs {
  help: boolean;
  check: boolean;
  mutate: boolean;
  includeExtraSigner: boolean;
  all: boolean;
  preset?: string;
  txSignature?: string;
  cluster: SolanaCluster;
  format: OutputFormat;
  outPath?: string;
  messageVersion: MessageVersion;
  fixtures: string[];
}

function parseCliArgs(argv: string[]): ParsedArgs {
  const parsed: ParsedArgs = {
    help: false,
    check: false,
    mutate: false,
    includeExtraSigner: false,
    all: false,
    cluster: 'devnet',
    format: 'terminal',
    messageVersion: 'legacy',
    fixtures: [],
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!;
    if (arg === '--help' || arg === '-h') {
      parsed.help = true;
    } else if (arg === '--check') {
      parsed.check = true;
    } else if (arg === '--mutate') {
      parsed.mutate = true;
    } else if (arg === '--include-extra-signer') {
      parsed.includeExtraSigner = true;
    } else if (arg === '--all') {
      parsed.all = true;
    } else if (arg === '--v0') {
      parsed.messageVersion = 'v0';
    } else if (arg === '--tx') {
      const val = argv[++i];
      if (!val || val.startsWith('-')) {
        throw new ScenarioValidationError(
          'Missing Base58 transaction signature for --tx',
          'INVALID_CLI_ARGS',
        );
      }
      parsed.txSignature = val;
    } else if (arg === '--cluster') {
      const val = argv[++i];
      if (val !== 'devnet' && val !== 'mainnet-beta') {
        throw new ScenarioValidationError(
          `Invalid --cluster "${String(val)}". Expected devnet or mainnet-beta.`,
          'INVALID_CLI_ARGS',
        );
      }
      parsed.cluster = val;
    } else if (arg === '--preset') {
      const val = argv[++i];
      if (!val || val.startsWith('-')) {
        throw new ScenarioValidationError(
          'Missing value for --preset (expected preset ID or "all")',
          'INVALID_CLI_ARGS',
        );
      }
      parsed.preset = val;
    } else if (arg === '--format') {
      const val = argv[++i];
      if (val !== 'terminal' && val !== 'json' && val !== 'markdown') {
        throw new ScenarioValidationError(
          `Invalid --format value "${String(val)}". Expected terminal, json, or markdown.`,
          'INVALID_CLI_ARGS',
        );
      }
      parsed.format = val;
    } else if (arg === '--out') {
      const val = argv[++i];
      if (!val || val.startsWith('-')) {
        throw new ScenarioValidationError(
          'Missing file path for --out',
          'INVALID_CLI_ARGS',
        );
      }
      parsed.outPath = val;
    } else if (arg.startsWith('-')) {
      throw new ScenarioValidationError(
        `Unknown CLI option "${arg}"`,
        'INVALID_CLI_ARGS',
      );
    } else {
      parsed.fixtures.push(arg);
    }
  }

  return parsed;
}

function formatOutput(
  reports: IntentDiffReport[],
  format: OutputFormat,
  singleTarget: boolean,
): string {
  const payload = singleTarget && reports.length === 1 ? reports[0]! : reports;
  switch (format) {
    case 'json':
      return formatJson(payload);
    case 'markdown':
      return formatMarkdown(payload);
    case 'terminal':
    default:
      return formatTerminal(payload);
  }
}

export async function runCli(
  argv: string[],
  io: CliIo = {
    stdout: (text) => process.stdout.write(`${text}\n`),
    stderr: (text) => process.stderr.write(`${text}\n`),
    env: process.env,
  },
): Promise<0 | 1 | 2> {
  try {
    const args = parseCliArgs(argv);

    if (args.help) {
      io.stdout(USAGE_TEXT.trimEnd());
      return 0;
    }

    if (args.txSignature) {
      const liveReport = await inspectLiveTransaction(
        args.txSignature,
        args.cluster,
      );
      if (args.format === 'json') {
        io.stdout(JSON.stringify(liveReport, null, 2));
      } else {
        const lines = [
          `IntentDiff Live Chain Audit (${liveReport.cluster} · ${liveReport.messageVersion})`,
          `Signature: ${liveReport.signature}`,
          `Explorer:  ${liveReport.explorerUrl}`,
          `Verdict:   ${liveReport.overallVerdict} — ${liveReport.summaryLine}`,
          ...liveReport.instructions.map(
            (ix) =>
              `  [${ix.index}] ${ix.programLabel} (${ix.clearSigningStatus})${
                ix.preview?.interpolatedIntent
                  ? ` -> ${ix.preview.interpolatedIntent}`
                  : ix.warning
                    ? ` -> ${ix.warning}`
                    : ''
              }`,
          ),
        ];
        io.stdout(lines.join('\n'));
      }
      return liveReport.overallVerdict === 'CLEAR_SIGNED' ? 0 : 1;
    }

    if (!args.all && !args.preset && args.fixtures.length === 0) {
      io.stderr('Error: Provide at least one fixture path, --all, --preset <id|all>, or --tx <sig>.');
      io.stderr(USAGE_TEXT.trimEnd());
      return 2;
    }

    const reports: IntentDiffReport[] = [];
    let singleTarget = false;

    if (args.preset) {
      if (args.preset === 'all') {
        const presetResults = await runPresets();
        for (const item of presetResults) {
          reports.push(item.report);
        }
      } else {
        singleTarget = true;
        reports.push(await runPreset(args.preset));
      }
    } else {
      const targetFiles = args.all ? [...BASELINE_FIXTURES] : args.fixtures;
      singleTarget = !args.all && targetFiles.length === 1;
      for (const file of targetFiles) {
        const report = await verifyScenarioFile(file, {
          mutate: args.mutate,
          includeExtraSigner: args.includeExtraSigner,
          messageVersion: args.messageVersion,
        });
        reports.push(report);
      }
    }

    const rendered = formatOutput(reports, args.format, singleTarget);
    io.stdout(rendered);

    if (args.outPath) {
      const resolvedOut = path.resolve(args.outPath);
      fs.mkdirSync(path.dirname(resolvedOut), { recursive: true });
      fs.writeFileSync(resolvedOut, `${rendered}\n`, 'utf8');
    }

    const stepSummaryPath = (io.env ?? process.env).GITHUB_STEP_SUMMARY;
    if (stepSummaryPath && stepSummaryPath.trim().length > 0) {
      const mdSummary = formatMarkdown(reports);
      fs.mkdirSync(path.dirname(path.resolve(stepSummaryPath)), {
        recursive: true,
      });
      fs.appendFileSync(stepSummaryPath, `${mdSummary}\n`, 'utf8');
    }

    const anyFailed = reports.some((r) => r.exitCode !== 0);
    return anyFailed ? 1 : 0;
  } catch (err) {
    if (err instanceof ScenarioValidationError) {
      io.stderr(`[${err.code}] ${err.message}`);
      return 2;
    }
    const detail = err instanceof Error ? err.message : String(err);
    io.stderr(`[RUNTIME_ERROR] ${detail}`);
    return 2;
  }
}

const isDirectEntry = (() => {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return path.resolve(entry) === path.resolve(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
})();

if (isDirectEntry) {
  runCli(process.argv.slice(2)).then((code) => {
    process.exitCode = code;
  });
}
