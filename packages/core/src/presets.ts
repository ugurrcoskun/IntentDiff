import {
  ScenarioValidationError,
  loadScenarioFromFile,
} from './scenario.js';
import type {
  IntentDiffReport,
  PresetDescriptor,
  PresetRunResult,
} from './types.js';
import { mutateScenario } from './mutate.js';
import { verifyScenario } from './verify.js';

interface InternalPresetConfig {
  descriptor: PresetDescriptor;
  fixturePath: string;
  mutate: boolean;
  includeExtraSigner?: boolean;
}

const PRESET_CONFIGS: readonly InternalPresetConfig[] = [
  {
    descriptor: {
      id: 'swap-pass',
      title: 'Healthy Swap (100 USDC → min 0.62 SOL)',
      badge: 'PASS',
      flow: 'swap.exactIn',
      description:
        'Baseline SwapExactIn scenario where user intent, compiled Solana message, Codama sRFC 39 preview, and all declared blind-spot mutations pass.',
      expectedOutcome: 'PASS',
    },
    fixturePath: 'fixtures/swap-usdc-sol.json',
    mutate: true,
  },
  {
    descriptor: {
      id: 'swap-builder-bug',
      title: 'Builder Slippage Bug (Intent 0.62 → Msg 0.60 SOL)',
      badge: 'BUILDER FAIL',
      flow: 'swap.exactIn',
      description:
        'Simulates a dApp builder regression that encodes 0.60 SOL instead of 0.62 SOL. Message layer FAILS while Preview layer PASSES (wallet honest, product wrong).',
      expectedOutcome: 'FAIL',
      faults: {
        builderWrongMinOutSol: '0.60',
      },
    },
    fixturePath: 'fixtures/swap-usdc-sol.json',
    mutate: false,
  },
  {
    descriptor: {
      id: 'swap-decimals-drift',
      title: 'IDL Decimals Drift (Msg 0.62 SOL → Preview 6.2 SOL)',
      badge: 'PREVIEW FAIL',
      flow: 'swap.exactIn',
      description:
        'Transaction message bytes are exact (0.62 SOL), but Codama IDL minAmountOut decimals drifted from 9 to 8 — wallet preview misleads user with 6.2 SOL.',
      expectedOutcome: 'FAIL',
      faults: {
        idlWrongDecimals: 8,
      },
    },
    fixturePath: 'fixtures/swap-usdc-sol.json',
    mutate: false,
  },
  {
    descriptor: {
      id: 'swap-blind-spot',
      title: 'Hidden Slippage Blind Spot (minAmountOut skipped)',
      badge: 'BLIND SPOT',
      flow: 'swap.exactIn',
      description:
        'Codama IDL sets skip:"always" on minAmountOut and drops it from interpolatedIntent. Mutating 0.62 -> 0.31 SOL changes tx bytes while preview stays identical.',
      expectedOutcome: 'FAIL',
      faults: {
        idlHideField: 'minAmountOut',
      },
    },
    fixturePath: 'fixtures/swap-usdc-sol.json',
    mutate: true,
  },
  {
    descriptor: {
      id: 'stake-legacy-clock-bug',
      title: 'Stake Withdraw: Legacy Clock Layout and Extra Signer',
      badge: 'UNVERIFIABLE',
      flow: 'stake.withdraw',
      description:
        'Legacy Stake Withdraw shifts the authority account. A separate probe checks extra signer visibility on the supported Stake layout.',
      expectedOutcome: 'UNVERIFIABLE',
      faults: {
        injectLegacyStakeClockLayout: true,
      },
    },
    fixturePath: 'fixtures/legacy-stake-withdraw-bug.json',
    mutate: false,
  },
];

export const PRESET_DESCRIPTORS: readonly PresetDescriptor[] =
  PRESET_CONFIGS.map((cfg) => cfg.descriptor);

export function listPresets(): PresetDescriptor[] {
  return PRESET_CONFIGS.map((cfg) => ({
    ...cfg.descriptor,
    ...(cfg.descriptor.faults ? { faults: { ...cfg.descriptor.faults } } : {}),
  }));
}

/**
 * Executes a single live preset by ID through the real @solana/kit and
 * @codama/dynamic-instructions@1.0.0 engine.
 */
export async function runPreset(
  id: string,
  options: { baseDir?: string } = {},
): Promise<IntentDiffReport> {
  const cfg = PRESET_CONFIGS.find((entry) => entry.descriptor.id === id);
  if (!cfg) {
    const validIds = PRESET_CONFIGS.map((c) => c.descriptor.id).join(', ');
    throw new ScenarioValidationError(
      `Unknown preset "${id}". Valid preset IDs: ${validIds}`,
      'UNKNOWN_PRESET',
    );
  }

  const scenario = loadScenarioFromFile(cfg.fixturePath, options.baseDir);
  const report = await verifyScenario(
    {
      ...scenario,
      id: cfg.descriptor.id,
      title: cfg.descriptor.title,
    },
    {
      faults: cfg.descriptor.faults,
      mutate: cfg.mutate,
      includeExtraSigner: cfg.includeExtraSigner,
      baseDir: options.baseDir,
    },
  );

  if (id === 'stake-legacy-clock-bug') {
    const modern = loadScenarioFromFile('fixtures/stake-withdraw.json', options.baseDir);
    if (modern.flow !== 'stake.withdraw') throw new Error('The signer probe requires a Stake Withdraw fixture.');
    // Occupy the documented optional account so the added signer is a remaining account.
    report.mutations = await mutateScenario({
      ...modern,
      input: { ...modern.input, lockupAuthority: modern.input.feePayer },
    }, { baseDir: options.baseDir, targets: ['extraSigner'] });
    for (const finding of report.mutations.findings) {
      finding.explanation = `Supported Stake layout probe. ${finding.explanation}`;
    }
  }

  return report;
}

/**
 * Executes all 5 live presets and returns an array of `{ id, label, descriptor, report }`.
 */
export async function runPresets(
  options: { baseDir?: string } = {},
): Promise<PresetRunResult[]> {
  const results: PresetRunResult[] = [];
  for (const cfg of PRESET_CONFIGS) {
    const report = await runPreset(cfg.descriptor.id, options);
    results.push({
      id: cfg.descriptor.id,
      label: cfg.descriptor.title,
      descriptor: {
        ...cfg.descriptor,
        ...(cfg.descriptor.faults
          ? { faults: { ...cfg.descriptor.faults } }
          : {}),
      },
      report,
    });
  }
  return results;
}
