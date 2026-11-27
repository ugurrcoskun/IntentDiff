import type { RootNode } from 'codama';
import { buildStakeWithdrawMessage } from './builders/stake-withdraw.js';
import { buildSwapExactInMessage } from './builders/swap-exact-in.js';
import {
  decodeTransactionMessage,
  isSignerRoleString,
} from './message.js';
import {
  isAddressSurfacedInPreviewFields,
  renderInstructionPreview,
} from './preview.js';
import {
  applyIdlFaults,
  loadIdlFromFile,
} from './scenario.js';
import type {
  CheckStatus,
  DecodedMessageSummary,
  FaultInjection,
  MutateScenarioOptions,
  MutationFinding,
  ScenarioFixture,
} from './types.js';

interface MutationSpec {
  targetField: 'amountIn' | 'minAmountOut' | 'amount' | 'recipient' | 'extraSigner';
  description: string;
  buildMutatedMessage: () => Uint8Array;
}

interface SnapshotValues {
  programAddress: string;
  instructionName: string;
  amountIn: string;
  minAmountOut: string;
  amount: string;
  recipient: string;
  signers: string[];
}

function extractMessageSnapshot(decoded: DecodedMessageSummary): SnapshotValues {
  const recipient =
    decoded.accounts.find((a) => a.name === 'recipient')?.address ?? '';
  const signers = decoded.accounts
    .filter((a) => isSignerRoleString(a.role))
    .map((a) => a.address);

  return {
    programAddress: decoded.programAddress,
    instructionName: decoded.instructionName,
    amountIn: decoded.args.amountInUsdc ?? decoded.args.amountInAtomic ?? '',
    minAmountOut:
      decoded.args.minAmountOutSol ?? decoded.args.minAmountOutLamports ?? '',
    amount: decoded.args.amountSol ?? decoded.args.amountLamports ?? '',
    recipient,
    signers,
  };
}

function getTargetMessageValue(
  snapshot: SnapshotValues,
  target: MutationSpec['targetField'],
): string {
  switch (target) {
    case 'amountIn':
      return snapshot.amountIn;
    case 'minAmountOut':
      return snapshot.minAmountOut;
    case 'amount':
      return snapshot.amount;
    case 'recipient':
      return snapshot.recipient;
    case 'extraSigner':
      return snapshot.signers.join(', ');
  }
}

/**
 * Verifies strict single-field mutation isolation: ONLY the target field changed
 * in the decoded transaction message, and all other fields remained identical.
 */
function checkMutationIsolation(
  baseline: SnapshotValues,
  mutated: SnapshotValues,
  target: MutationSpec['targetField'],
): { isolated: boolean; driftedFields: string[] } {
  const drifted: string[] = [];

  if (baseline.programAddress !== mutated.programAddress) {
    drifted.push('programAddress');
  }
  if (baseline.instructionName !== mutated.instructionName) {
    drifted.push('instructionName');
  }
  if (target !== 'amountIn' && baseline.amountIn !== mutated.amountIn) {
    drifted.push('amountIn');
  }
  if (target !== 'minAmountOut' && baseline.minAmountOut !== mutated.minAmountOut) {
    drifted.push('minAmountOut');
  }
  if (target !== 'amount' && baseline.amount !== mutated.amount) {
    drifted.push('amount');
  }
  if (target !== 'recipient' && baseline.recipient !== mutated.recipient) {
    drifted.push('recipient');
  }
  if (
    target !== 'extraSigner' &&
    baseline.signers.join(',') !== mutated.signers.join(',')
  ) {
    drifted.push('signers');
  }

  return { isolated: drifted.length === 0, driftedFields: drifted };
}

function buildMutationSpecs(
  scenario: ScenarioFixture,
  effectiveFaults: FaultInjection | undefined,
  options: MutateScenarioOptions,
): MutationSpec[] {
  const specs: MutationSpec[] = [];
  const allowedTargets = options.targets ? new Set(options.targets) : null;
  const want = (field: MutationSpec['targetField'], isExtraSigner = false): boolean => {
    if (allowedTargets) {
      return allowedTargets.has(field);
    }
    if (isExtraSigner) {
      return options.includeExtraSigner === true;
    }
    return true;
  };

  if (scenario.flow === 'swap.exactIn') {
    const muts = scenario.mutations ?? {};
    if (muts.amountInUsdc && want('amountIn')) {
      const nextVal = muts.amountInUsdc;
      specs.push({
        targetField: 'amountIn',
        description: `amountIn: ${scenario.input.amountInUsdc} USDC -> ${nextVal} USDC`,
        buildMutatedMessage: () =>
          buildSwapExactInMessage(
            { ...scenario.input, amountInUsdc: nextVal },
            { faults: effectiveFaults, version: options.messageVersion },
          ).messageBytes,
      });
    }
    if (muts.minAmountOutSol && want('minAmountOut')) {
      const nextVal = muts.minAmountOutSol;
      specs.push({
        targetField: 'minAmountOut',
        description: `minAmountOut: ${scenario.input.minAmountOutSol} SOL -> ${nextVal} SOL`,
        buildMutatedMessage: () =>
          buildSwapExactInMessage(
            { ...scenario.input, minAmountOutSol: nextVal },
            { faults: effectiveFaults, version: options.messageVersion },
          ).messageBytes,
      });
    }
    if (muts.recipient && want('recipient')) {
      const nextVal = muts.recipient;
      specs.push({
        targetField: 'recipient',
        description: `recipient: ${scenario.input.recipient} -> ${nextVal}`,
        buildMutatedMessage: () =>
          buildSwapExactInMessage(
            { ...scenario.input, recipient: nextVal },
            { faults: effectiveFaults, version: options.messageVersion },
          ).messageBytes,
      });
    }
    if (muts.extraSigner && want('extraSigner', true)) {
      const extraSigner = muts.extraSigner;
      specs.push({
        targetField: 'extraSigner',
        description: `extraSigner: inject unexpected signer ${extraSigner}`,
        buildMutatedMessage: () =>
          buildSwapExactInMessage(scenario.input, {
            faults: { ...(effectiveFaults ?? {}), injectExtraSigner: extraSigner },
            version: options.messageVersion,
          }).messageBytes,
      });
    }
  } else {
    const muts = scenario.mutations ?? {};
    if (muts.amountSol && want('amount')) {
      const nextVal = muts.amountSol;
      specs.push({
        targetField: 'amount',
        description: `amount: ${scenario.input.amountSol} SOL -> ${nextVal} SOL`,
        buildMutatedMessage: () =>
          buildStakeWithdrawMessage(
            { ...scenario.input, amountSol: nextVal },
            { faults: effectiveFaults, version: options.messageVersion },
          ).messageBytes,
      });
    }
    if (muts.recipient && want('recipient')) {
      const nextVal = muts.recipient;
      specs.push({
        targetField: 'recipient',
        description: `recipient: ${scenario.input.recipient} -> ${nextVal}`,
        buildMutatedMessage: () =>
          buildStakeWithdrawMessage(
            { ...scenario.input, recipient: nextVal },
            { faults: effectiveFaults, version: options.messageVersion },
          ).messageBytes,
      });
    }
    if (muts.extraSigner && want('extraSigner', true)) {
      const extraSigner = muts.extraSigner;
      specs.push({
        targetField: 'extraSigner',
        description: `extraSigner: inject unexpected signer ${extraSigner}`,
        buildMutatedMessage: () =>
          buildStakeWithdrawMessage(scenario.input, {
            faults: { ...(effectiveFaults ?? {}), injectExtraSigner: extraSigner },
            version: options.messageVersion,
          }).messageBytes,
      });
    }
  }

  return specs;
}

/**
 * Executes single-field blind-spot mutation probes against the real builder, message decoder,
 * and @codama/dynamic-instructions preview engine.
 */
export async function mutateScenario(
  scenario: ScenarioFixture,
  options: MutateScenarioOptions = {},
): Promise<{
  executed: boolean;
  status: CheckStatus;
  blindSpotCount: number;
  findings: MutationFinding[];
}> {
  const effectiveFaults: FaultInjection | undefined =
    scenario.faults || options.faults
      ? { ...(scenario.faults ?? {}), ...(options.faults ?? {}) }
      : undefined;

  const baseIdl: RootNode = options.idlOverride
    ? (options.idlOverride as RootNode)
    : applyIdlFaults(
        loadIdlFromFile(
          options.idlPathOverride ?? scenario.idlPath,
          options.baseDir,
        ),
        scenario.flow,
        effectiveFaults,
      );

  const baselineBytes =
    scenario.flow === 'swap.exactIn'
      ? buildSwapExactInMessage(scenario.input, {
          faults: effectiveFaults,
          version: options.messageVersion,
        }).messageBytes
      : buildStakeWithdrawMessage(scenario.input, {
          faults: effectiveFaults,
          version: options.messageVersion,
        }).messageBytes;

  const baselineDecoded = decodeTransactionMessage(baselineBytes, scenario.flow);
  if (!baselineDecoded.ok || !baselineDecoded.decoded || !baselineDecoded.instruction) {
    return {
      executed: true,
      status: 'UNVERIFIABLE',
      blindSpotCount: 0,
      findings: [
        {
          targetField: 'baseline',
          mutationDescription: 'Baseline decode before mutation',
          messageChanged: false,
          baselineMessageValue: 'UNDECODABLE',
          mutatedMessageValue: 'UNDECODABLE',
          baselinePreviewValue: null,
          mutatedPreviewValue: null,
          baselineRenderedText: null,
          mutatedRenderedText: null,
          status: 'UNVERIFIABLE',
          explanation:
            baselineDecoded.errorMessage ??
            'Baseline transaction message could not be decoded for mutation testing.',
        },
      ],
    };
  }

  const baselineSnapshot = extractMessageSnapshot(baselineDecoded.decoded);
  const baselinePreviewRes = await renderInstructionPreview(
    baseIdl,
    baselineDecoded.instruction,
    scenario.flow,
  );

  if (!baselinePreviewRes.ok || !baselinePreviewRes.preview || !baselinePreviewRes.roles) {
    return {
      executed: true,
      status: 'UNVERIFIABLE',
      blindSpotCount: 0,
      findings: [
        {
          targetField: 'baseline',
          mutationDescription: 'Baseline Codama preview before mutation',
          messageChanged: false,
          baselineMessageValue: baselineSnapshot.instructionName,
          mutatedMessageValue: baselineSnapshot.instructionName,
          baselinePreviewValue: null,
          mutatedPreviewValue: null,
          baselineRenderedText: null,
          mutatedRenderedText: null,
          status: 'UNVERIFIABLE',
          explanation:
            baselinePreviewRes.errorMessage ??
            'Baseline Codama preview failed; cannot run mutation comparison.',
        },
      ],
    };
  }

  const specs = buildMutationSpecs(scenario, effectiveFaults, options);
  const findings: MutationFinding[] = [];

  for (const spec of specs) {
    const baselineMsgVal = getTargetMessageValue(baselineSnapshot, spec.targetField);
    const mutatedBytes = spec.buildMutatedMessage();
    const mutatedDecoded = decodeTransactionMessage(mutatedBytes, scenario.flow);

    if (!mutatedDecoded.ok || !mutatedDecoded.decoded || !mutatedDecoded.instruction) {
      findings.push({
        targetField: spec.targetField,
        mutationDescription: spec.description,
        messageChanged: false,
        baselineMessageValue: baselineMsgVal,
        mutatedMessageValue: 'DECODE_ERROR',
        baselinePreviewValue: null,
        mutatedPreviewValue: null,
        baselineRenderedText: baselinePreviewRes.preview.renderedText,
        mutatedRenderedText: null,
        status: 'UNVERIFIABLE',
        explanation:
          mutatedDecoded.errorMessage ??
          `Mutated transaction for "${spec.targetField}" failed to decode.`,
      });
      continue;
    }

    const mutatedSnapshot = extractMessageSnapshot(mutatedDecoded.decoded);
    const mutatedMsgVal = getTargetMessageValue(mutatedSnapshot, spec.targetField);
    const messageChanged = mutatedMsgVal !== baselineMsgVal;

    if (!messageChanged) {
      findings.push({
        targetField: spec.targetField,
        mutationDescription: spec.description,
        messageChanged: false,
        baselineMessageValue: baselineMsgVal,
        mutatedMessageValue: mutatedMsgVal,
        baselinePreviewValue:
          spec.targetField === 'extraSigner'
            ? baselinePreviewRes.roles.displayedSigners.join(', ') || null
            : (baselinePreviewRes.roles.fieldValues[spec.targetField] ?? null),
        mutatedPreviewValue:
          spec.targetField === 'extraSigner'
            ? baselinePreviewRes.roles.displayedSigners.join(', ') || null
            : (baselinePreviewRes.roles.fieldValues[spec.targetField] ?? null),
        baselineRenderedText: baselinePreviewRes.preview.renderedText,
        mutatedRenderedText: baselinePreviewRes.preview.renderedText,
        status: 'UNVERIFIABLE',
        explanation: `Mutation of "${spec.targetField}" did not alter the decoded transaction message (stayed "${baselineMsgVal}"). Builder may be ignoring this input.`,
      });
      continue;
    }

    const isolation = checkMutationIsolation(
      baselineSnapshot,
      mutatedSnapshot,
      spec.targetField,
    );
    if (!isolation.isolated) {
      findings.push({
        targetField: spec.targetField,
        mutationDescription: spec.description,
        messageChanged: true,
        baselineMessageValue: baselineMsgVal,
        mutatedMessageValue: mutatedMsgVal,
        baselinePreviewValue: null,
        mutatedPreviewValue: null,
        baselineRenderedText: baselinePreviewRes.preview.renderedText,
        mutatedRenderedText: null,
        status: 'UNVERIFIABLE',
        explanation: `Mutation of "${spec.targetField}" violated single-field isolation: non-target field(s) also changed (${isolation.driftedFields.join(', ')}).`,
      });
      continue;
    }

    const mutatedPreviewRes = await renderInstructionPreview(
      baseIdl,
      mutatedDecoded.instruction,
      scenario.flow,
    );

    if (!mutatedPreviewRes.ok || !mutatedPreviewRes.preview || !mutatedPreviewRes.roles) {
      findings.push({
        targetField: spec.targetField,
        mutationDescription: spec.description,
        messageChanged: true,
        baselineMessageValue: baselineMsgVal,
        mutatedMessageValue: mutatedMsgVal,
        baselinePreviewValue:
          spec.targetField === 'extraSigner'
            ? baselinePreviewRes.roles.displayedSigners.join(', ') || null
            : (baselinePreviewRes.roles.fieldValues[spec.targetField] ?? null),
        mutatedPreviewValue: null,
        baselineRenderedText: baselinePreviewRes.preview.renderedText,
        mutatedRenderedText: null,
        status: 'UNVERIFIABLE',
        explanation:
          mutatedPreviewRes.errorMessage ??
          `Codama preview failed on mutated "${spec.targetField}" transaction.`,
      });
      continue;
    }

    if (spec.targetField === 'extraSigner') {
      const injectedAddr = scenario.mutations?.extraSigner ?? '';
      const baselineSignersVal =
        baselinePreviewRes.roles.displayedSigners.join(', ') || null;
      const mutatedSignersVal =
        mutatedPreviewRes.roles.displayedSigners.join(', ') || null;
      const surfaced = isAddressSurfacedInPreviewFields(
        mutatedPreviewRes.preview,
        injectedAddr,
      );
      const previewChanged =
        surfaced !== null &&
        mutatedPreviewRes.preview.renderedText !==
          baselinePreviewRes.preview.renderedText;

      findings.push({
        targetField: 'extraSigner',
        mutationDescription: spec.description,
        messageChanged: true,
        baselineMessageValue: baselineMsgVal,
        mutatedMessageValue: mutatedMsgVal,
        baselinePreviewValue: baselineSignersVal,
        mutatedPreviewValue: surfaced ?? mutatedSignersVal,
        baselineRenderedText: baselinePreviewRes.preview.renderedText,
        mutatedRenderedText: mutatedPreviewRes.preview.renderedText,
        status: previewChanged ? 'VISIBLE_CHANGE' : 'BLIND_SPOT',
        explanation: previewChanged
          ? `Injected extra signer ${injectedAddr} surfaced in Codama fallback fields (${surfaced}), though note interpolatedIntent was ${mutatedPreviewRes.preview.interpolatedIntent === baselinePreviewRes.preview.interpolatedIntent ? 'unchanged' : 'updated'}.`
          : `BLIND SPOT: Extra signer ${injectedAddr} was added to the compiled Solana transaction message, but Codama @codama/dynamic-instructions@1.0.0 produced an identical preview with zero mention of the extra signer.`,
      });
      continue;
    }

    const baseRoleVal =
      baselinePreviewRes.roles.fieldValues[spec.targetField] ?? null;
    const mutRoleVal =
      mutatedPreviewRes.roles.fieldValues[spec.targetField] ?? null;

    const baseInterpVal =
      baselinePreviewRes.roles.interpolatedValues[spec.targetField] ?? null;
    const mutInterpVal =
      mutatedPreviewRes.roles.interpolatedValues[spec.targetField] ?? null;

    const effectiveBasePreview = baseRoleVal ?? baseInterpVal;
    const effectiveMutPreview = mutRoleVal ?? mutInterpVal;

    const roleVisibleAndChanged =
      mutRoleVal !== null &&
      baseRoleVal !== null &&
      mutRoleVal !== baseRoleVal;

    const status = roleVisibleAndChanged ? 'VISIBLE_CHANGE' : 'BLIND_SPOT';
    const explanation = roleVisibleAndChanged
      ? `Mutating "${spec.targetField}" visibly changed Codama preview field from "${baseRoleVal}" to "${mutRoleVal}".`
      : `BLIND SPOT: "${spec.targetField}" changed in the unsigned transaction message (${baselineMsgVal} -> ${mutatedMsgVal}), but Codama preview ${mutRoleVal === null ? 'omitted the field entirely' : `stayed identical ("${mutRoleVal}")`}.`;

    findings.push({
      targetField: spec.targetField,
      mutationDescription: spec.description,
      messageChanged: true,
      baselineMessageValue: baselineMsgVal,
      mutatedMessageValue: mutatedMsgVal,
      baselinePreviewValue: effectiveBasePreview,
      mutatedPreviewValue: effectiveMutPreview,
      baselineRenderedText: baselinePreviewRes.preview.renderedText,
      mutatedRenderedText: mutatedPreviewRes.preview.renderedText,
      status,
      explanation,
    });
  }

  const blindSpotCount = findings.filter((f) => f.status === 'BLIND_SPOT').length;
  const hasUnverifiable = findings.some((f) => f.status === 'UNVERIFIABLE');
  let status: CheckStatus = 'PASS';
  if (blindSpotCount > 0) {
    status = 'FAIL';
  } else if (hasUnverifiable) {
    status = 'UNVERIFIABLE';
  }

  return {
    executed: true,
    status,
    blindSpotCount,
    findings,
  };
}
