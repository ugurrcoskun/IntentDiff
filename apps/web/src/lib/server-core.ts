import fs from 'node:fs';
import path from 'node:path';
import {
  analyzeSrfc41,
  formatMarkdown,
  listPresets,
  runPreset,
  runPresets,
  validateScenario,
  verifyScenario,
  type ScenarioFixture,
} from '@intentdiff/core';
import deployment from '../../../../artifacts/devnet-deployment.json';
import type {
  AnalyzeApiResponse,
  AnalyzeRequestPayload,
  DevnetDeploymentInfo,
  FlowKind,
  PresetRunEntry,
  PresetsApiResponse,
  Srfc41ApiResponse,
  Srfc41RequestPayload,
  TemplateBundleResponse,
} from './types';
import { PayloadValidationError } from './validation';

const WHITELISTED_FIXTURES: Record<FlowKind, { fixtureRel: string; idlRel: string }> = {
  'swap.exactIn': {
    fixtureRel: 'fixtures/swap-usdc-sol.json',
    idlRel: 'fixtures/swap.idl.json',
  },
  'stake.withdraw': {
    fixtureRel: 'fixtures/stake-withdraw.json',
    idlRel: 'fixtures/stake.idl.json',
  },
};

export function resolveRepoRoot(): string {
  const candidates = [
    process.cwd(),
    path.resolve(process.cwd(), '..'),
    path.resolve(process.cwd(), '../..'),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, 'fixtures', 'swap.idl.json'))) {
      return dir;
    }
  }
  return process.cwd();
}

function readJsonFile<T>(absolutePath: string): T {
  const raw = fs.readFileSync(absolutePath, 'utf8');
  return JSON.parse(raw) as T;
}

export function loadDevnetDeploymentInfo(): DevnetDeploymentInfo {
  return {
    network: deployment.cluster,
    programId: deployment.programId,
    explorerUrl: deployment.deployed ? deployment.explorerUrl : null,
    deployed: deployment.deployed,
    deploySignature: deployment.deploySignature ?? undefined,
    sampleSwapSignature: deployment.sampleSwapSignature ?? undefined,
    note: deployment.honestyDisclosure.claimStatus,
  };
}

export function getTemplateBundle(flow: FlowKind): TemplateBundleResponse {
  const repoRoot = resolveRepoRoot();
  const entry = WHITELISTED_FIXTURES[flow];
  const idl = readJsonFile<Record<string, unknown>>(path.join(repoRoot, entry.idlRel));
  const fixtureRaw = readJsonFile<Record<string, unknown>>(
    path.join(repoRoot, entry.fixtureRel),
  );

  // Strip idlPath so clients see that paths are server-controlled
  const { idlPath: _omitted, ...safeFixture } = fixtureRaw;
  void _omitted;

  return {
    flow,
    idl,
    fixture: safeFixture,
  };
}

export async function getPresetsPayload(presetId?: string): Promise<PresetsApiResponse> {
  const repoRoot = resolveRepoRoot();
  const devnet = loadDevnetDeploymentInfo();

  let entries: PresetRunEntry[];
  if (presetId) {
    const report = await runPreset(presetId, { baseDir: repoRoot });
    const descriptor = listPresets().find((d) => d.id === presetId) ?? {
      id: report.scenarioId,
      title: report.scenarioTitle,
      badge: report.overallStatus,
      flow: report.flow,
      description: report.summaryLine,
      expectedOutcome: report.overallStatus,
    };
    entries = [
      {
        id: descriptor.id,
        label: descriptor.title,
        descriptor,
        report,
        markdown: formatMarkdown(report),
      },
    ];
  } else {
    const all = await runPresets({ baseDir: repoRoot });
    entries = all.map((item) => ({
      id: item.id,
      label: item.label,
      descriptor: item.descriptor,
      report: item.report,
      markdown: formatMarkdown(item.report),
    }));
  }

  return {
    presets: entries,
    generatedAt: new Date().toISOString(),
    engine: '@codama/dynamic-instructions@1.0.0',
    devnet,
  };
}

export async function getPresetsPayloadSafe(): Promise<PresetsApiResponse | null> {
  try {
    return await getPresetsPayload();
  } catch {
    return null;
  }
}

function buildScenarioFromWhitelistedBase(
  payload: AnalyzeRequestPayload,
  repoRoot: string,
): { scenario: ScenarioFixture; baselineScenario: ScenarioFixture } {
  const whitelisted = WHITELISTED_FIXTURES[payload.flow];
  const baseRaw = readJsonFile<ScenarioFixture>(
    path.join(repoRoot, whitelisted.fixtureRel),
  );

  // Deep clone baseline safely
  const baselineScenario = structuredClone(baseRaw);
  baselineScenario.idlPath = whitelisted.idlRel;

  const scenario = structuredClone(baseRaw);
  // Always pin idlPath to whitelisted repo constant — NEVER trust client path
  scenario.idlPath = whitelisted.idlRel;

  if (payload.customFixture) {
    if (payload.customFixture.id) scenario.id = payload.customFixture.id;
    if (payload.customFixture.title) scenario.title = payload.customFixture.title;
    if (payload.customFixture.input) {
      scenario.input = {
        ...scenario.input,
        ...payload.customFixture.input,
      } as ScenarioFixture['input'];
    }
    if (payload.customFixture.expect) {
      scenario.expect = {
        ...scenario.expect,
        ...payload.customFixture.expect,
      } as ScenarioFixture['expect'];
    }
    if (payload.customFixture.mutations) {
      scenario.mutations = {
        ...(scenario.mutations ?? {}),
        ...payload.customFixture.mutations,
      } as ScenarioFixture['mutations'];
    }
  }

  if (payload.inputOverrides) {
    scenario.input = {
      ...scenario.input,
      ...payload.inputOverrides,
    } as ScenarioFixture['input'];

    // Ensure automated --mutate targets never collide with a manual lab override
    if (scenario.flow === 'swap.exactIn' && scenario.mutations) {
      if (
        payload.inputOverrides.minAmountOutSol &&
        scenario.mutations.minAmountOutSol === payload.inputOverrides.minAmountOutSol
      ) {
        scenario.mutations.minAmountOutSol =
          payload.inputOverrides.minAmountOutSol === '0.15' ? '0.62' : '0.15';
      }
      if (
        payload.inputOverrides.recipient &&
        scenario.mutations.recipient === payload.inputOverrides.recipient
      ) {
        scenario.mutations.recipient = baselineScenario.input.recipient;
      }
    } else if (scenario.flow === 'stake.withdraw' && scenario.mutations) {
      if (
        payload.inputOverrides.amountSol &&
        scenario.mutations.amountSol === payload.inputOverrides.amountSol
      ) {
        scenario.mutations.amountSol =
          payload.inputOverrides.amountSol === '7.5' ? '1.5' : '7.5';
      }
      if (
        payload.inputOverrides.recipient &&
        scenario.mutations.recipient === payload.inputOverrides.recipient
      ) {
        scenario.mutations.recipient = baselineScenario.input.recipient;
      }
    }
  }

  return { scenario, baselineScenario };
}

export async function runLiveAnalysis(
  payload: AnalyzeRequestPayload,
): Promise<AnalyzeApiResponse> {
  const repoRoot = resolveRepoRoot();

  if (
    payload.presetId &&
    !payload.inputOverrides &&
    !payload.faults &&
    !payload.customIdl &&
    !payload.customFixture
  ) {
    const report = await runPreset(payload.presetId, { baseDir: repoRoot });
    return {
      report,
      markdown: formatMarkdown(report),
      generatedAt: new Date().toISOString(),
    };
  }

  const { scenario, baselineScenario } = buildScenarioFromWhitelistedBase(
    payload,
    repoRoot,
  );

  const shouldMutate = payload.runMutations ?? true;

  let report;
  try {
    report = await verifyScenario(validateScenario(scenario), {
      baseDir: repoRoot,
      idlOverride: payload.customIdl,
      faults: payload.faults,
      mutate: shouldMutate,
    });
  } catch (err) {
    throw new PayloadValidationError(
      `Verification engine rejected scenario: ${(err as Error).message}`,
      400,
    );
  }

  let baselineReport;
  if (payload.compareBaseline) {
    const hasMessageMutation = Boolean(
      (payload.inputOverrides && Object.keys(payload.inputOverrides).length > 0) ||
        payload.faults?.injectExtraSigner ||
        payload.faults?.builderWrongMinOutSol ||
        payload.faults?.builderWrongAmountSol,
    );

    // When testing a message mutation under a candidate IDL, render both baseline & mutated
    // through the same candidate IDL so identical screens prove a true blind spot.
    // When only IDL faults (e.g. decimals 9->8) are toggled with no message change, compare
    // against the clean healthy IDL so the display drift is visible side by side.
    const baselineIdlFaults =
      hasMessageMutation && payload.faults
        ? {
            ...(payload.faults.idlHideField
              ? { idlHideField: payload.faults.idlHideField }
              : {}),
            ...(payload.faults.idlWrongDecimals !== undefined
              ? { idlWrongDecimals: payload.faults.idlWrongDecimals }
              : {}),
          }
        : undefined;

    baselineReport = await verifyScenario(baselineScenario, {
      baseDir: repoRoot,
      idlOverride: hasMessageMutation ? payload.customIdl : undefined,
      faults:
        baselineIdlFaults && Object.keys(baselineIdlFaults).length > 0
          ? baselineIdlFaults
          : undefined,
      mutate: false,
    });
  }

  return {
    report,
    baselineReport,
    markdown: formatMarkdown(report),
    generatedAt: new Date().toISOString(),
  };
}

export async function runLiveSrfc41(
  payload: Srfc41RequestPayload,
): Promise<Srfc41ApiResponse> {
  const report = await analyzeSrfc41({
    injectUnplannedRisk: payload.malicious,
    injectMalicious: payload.malicious,
    riskKind: payload.riskKind,
  });

  return {
    report,
    generatedAt: new Date().toISOString(),
  };
}
