import type { RootNode } from 'codama';
import { buildStakeWithdrawMessage } from './builders/stake-withdraw.js';
import { buildSwapExactInMessage } from './builders/swap-exact-in.js';
import {
  decodeTransactionMessage,
  isSignerRoleString,
} from './message.js';
import { mutateScenario } from './mutate.js';
import {
  comparePreviewAddressRole,
  comparePreviewAmountRole,
  isAddressSurfacedInPreviewFields,
  renderInstructionPreview,
} from './preview.js';
import {
  applyIdlFaults,
  formatAtomicToDecimal,
  loadIdlFromFile,
  loadScenarioFromFile,
  parseStrictU64String,
} from './scenario.js';
import type {
  CheckStatus,
  DecodedMessageSummary,
  FaultInjection,
  FieldComparison,
  IntentDiffReport,
  ScenarioFixture,
  VerifyScenarioOptions,
} from './types.js';

function buildIntentMap(scenario: ScenarioFixture): Record<string, string> {
  if (scenario.flow === 'swap.exactIn') {
    const amountInAtomic = parseStrictU64String(
      scenario.expect.amountInAtomic,
      'expect.amountInAtomic',
    );
    const minOutLamports = parseStrictU64String(
      scenario.expect.minAmountOutLamports,
      'expect.minAmountOutLamports',
    );
    return {
      flow: scenario.flow,
      program: scenario.expect.program,
      instruction: scenario.expect.instruction,
      amountIn: `${formatAtomicToDecimal(amountInAtomic, 6, 'USDC')} (${amountInAtomic.toString()} atomic)`,
      minAmountOut: `${formatAtomicToDecimal(minOutLamports, 9, 'SOL')} (${minOutLamports.toString()} lamports)`,
      recipient: scenario.expect.recipient,
      signer: scenario.input.user,
    };
  }

  const amountLamports = parseStrictU64String(
    scenario.expect.amountLamports,
    'expect.amountLamports',
  );
  return {
    flow: scenario.flow,
    program: scenario.expect.program,
    instruction: scenario.expect.instruction,
    amount: `${formatAtomicToDecimal(amountLamports, 9, 'SOL')} (${amountLamports.toString()} lamports)`,
    stake: scenario.input.stake,
    recipient: scenario.expect.recipient,
    withdrawAuthority: scenario.input.withdrawAuthority,
    ...(scenario.input.lockupAuthority
      ? { lockupAuthority: scenario.input.lockupAuthority }
      : {}),
  };
}

function getExpectedSigners(scenario: ScenarioFixture): string[] {
  if (scenario.flow === 'swap.exactIn') {
    return [scenario.input.user];
  }
  const signers = [scenario.input.withdrawAuthority];
  if (scenario.input.lockupAuthority) {
    signers.push(scenario.input.lockupAuthority);
  }
  return signers;
}

function getDecodedSigners(decoded: DecodedMessageSummary): string[] {
  return decoded.accounts
    .filter((acc) => isSignerRoleString(acc.role))
    .map((acc) => acc.address);
}

function compareMessageLayer(
  scenario: ScenarioFixture,
  decoded: DecodedMessageSummary,
): FieldComparison[] {
  const comparisons: FieldComparison[] = [];

  comparisons.push({
    field: 'program',
    label: 'Program Address',
    expected: scenario.expect.program,
    actual: decoded.programAddress,
    status:
      decoded.programAddress === scenario.expect.program ? 'PASS' : 'FAIL',
    ...(decoded.programAddress !== scenario.expect.program
      ? {
          reason: `Program mismatch: expected ${scenario.expect.program}, got ${decoded.programAddress}.`,
        }
      : {}),
  });

  comparisons.push({
    field: 'instruction',
    label: 'Instruction Name',
    expected: scenario.expect.instruction,
    actual: decoded.instructionName,
    status:
      decoded.instructionName === scenario.expect.instruction ? 'PASS' : 'FAIL',
    ...(decoded.instructionName !== scenario.expect.instruction
      ? {
          reason: `Instruction mismatch: expected ${scenario.expect.instruction}, got ${decoded.instructionName}.`,
        }
      : {}),
  });

  if (scenario.flow === 'swap.exactIn') {
    const expIn = parseStrictU64String(
      scenario.expect.amountInAtomic,
      'expect.amountInAtomic',
    );
    const expMinOut = parseStrictU64String(
      scenario.expect.minAmountOutLamports,
      'expect.minAmountOutLamports',
    );
    const actualInStr = decoded.args.amountInAtomic ?? null;
    const actualMinOutStr = decoded.args.minAmountOutLamports ?? null;
    const actualInFormatted =
      actualInStr !== null
        ? `${formatAtomicToDecimal(BigInt(actualInStr), 6, 'USDC')} (${actualInStr} atomic)`
        : null;
    const actualMinOutFormatted =
      actualMinOutStr !== null
        ? `${formatAtomicToDecimal(BigInt(actualMinOutStr), 9, 'SOL')} (${actualMinOutStr} lamports)`
        : null;

    const amountInOk = actualInStr === expIn.toString();
    comparisons.push({
      field: 'amountIn',
      label: 'Amount In (USDC)',
      expected: `${formatAtomicToDecimal(expIn, 6, 'USDC')} (${expIn.toString()} atomic)`,
      actual: actualInFormatted,
      status: amountInOk ? 'PASS' : 'FAIL',
      ...(!amountInOk
        ? {
            reason: `Builder encoded amountIn=${actualInFormatted ?? 'null'} instead of expected ${formatAtomicToDecimal(expIn, 6, 'USDC')}.`,
          }
        : {}),
    });

    const minOutOk = actualMinOutStr === expMinOut.toString();
    comparisons.push({
      field: 'minAmountOut',
      label: 'Minimum Output (minAmountOut)',
      expected: `${formatAtomicToDecimal(expMinOut, 9, 'SOL')} (${expMinOut.toString()} lamports)`,
      actual: actualMinOutFormatted,
      status: minOutOk ? 'PASS' : 'FAIL',
      ...(!minOutOk
        ? {
            reason: `Builder encoded minAmountOut=${actualMinOutFormatted ?? 'null'} instead of user intent ${formatAtomicToDecimal(expMinOut, 9, 'SOL')}.`,
          }
        : {}),
    });

    const actualRecipient =
      decoded.accounts.find((a) => a.name === 'recipient')?.address ?? null;
    const recipientOk = actualRecipient === scenario.expect.recipient;
    comparisons.push({
      field: 'recipient',
      label: 'Recipient',
      expected: scenario.expect.recipient,
      actual: actualRecipient,
      status: recipientOk ? 'PASS' : 'FAIL',
      ...(!recipientOk
        ? {
            reason: `Recipient mismatch: expected ${scenario.expect.recipient}, encoded ${actualRecipient ?? 'null'}.`,
          }
        : {}),
    });
  } else {
    const expLamports = parseStrictU64String(
      scenario.expect.amountLamports,
      'expect.amountLamports',
    );
    const actualLamportsStr = decoded.args.amountLamports ?? null;
    const actualFormatted =
      actualLamportsStr !== null
        ? `${formatAtomicToDecimal(BigInt(actualLamportsStr), 9, 'SOL')} (${actualLamportsStr} lamports)`
        : null;
    const amountOk = actualLamportsStr === expLamports.toString();
    comparisons.push({
      field: 'amount',
      label: 'Withdraw Amount (SOL)',
      expected: `${formatAtomicToDecimal(expLamports, 9, 'SOL')} (${expLamports.toString()} lamports)`,
      actual: actualFormatted,
      status: amountOk ? 'PASS' : 'FAIL',
      ...(!amountOk
        ? {
            reason: `Builder encoded amount=${actualFormatted ?? 'null'} instead of expected ${formatAtomicToDecimal(expLamports, 9, 'SOL')}.`,
          }
        : {}),
    });

    const actualRecipient =
      decoded.accounts.find((a) => a.name === 'recipient')?.address ?? null;
    const recipientOk = actualRecipient === scenario.expect.recipient;
    comparisons.push({
      field: 'recipient',
      label: 'Recipient',
      expected: scenario.expect.recipient,
      actual: actualRecipient,
      status: recipientOk ? 'PASS' : 'FAIL',
      ...(!recipientOk
        ? {
            reason: `Recipient mismatch: expected ${scenario.expect.recipient}, encoded ${actualRecipient ?? 'null'}.`,
          }
        : {}),
    });
  }

  // Signer authority audit: detect unexpected extra signers in instruction accounts
  const expectedSigners = getExpectedSigners(scenario);
  const decodedSigners = getDecodedSigners(decoded);
  const unexpectedSigners = decodedSigners.filter(
    (s) => !expectedSigners.includes(s),
  );
  const missingSigners = expectedSigners.filter(
    (s) => !decodedSigners.includes(s),
  );

  if (unexpectedSigners.length > 0 || missingSigners.length > 0) {
    comparisons.push({
      field: 'signers',
      label: 'Instruction Signers',
      expected: expectedSigners.join(', '),
      actual: decodedSigners.join(', '),
      status: 'FAIL',
      reason:
        unexpectedSigners.length > 0
          ? `Unexpected extra signer(s) in transaction message: ${unexpectedSigners.join(', ')}.`
          : `Missing expected signer(s) in transaction message: ${missingSigners.join(', ')}.`,
    });
  } else {
    comparisons.push({
      field: 'signers',
      label: 'Instruction Signers',
      expected: expectedSigners.join(', '),
      actual: decodedSigners.join(', '),
      status: 'PASS',
    });
  }

  return comparisons;
}

function buildSummaryLine(params: {
  scenario: ScenarioFixture;
  messageStatus: CheckStatus;
  previewStatus: CheckStatus;
  messageErrorCode?: string;
  previewErrorCode?: string;
  mutations: IntentDiffReport['mutations'];
  overallStatus: CheckStatus;
}): string {
  const {
    scenario,
    messageStatus,
    previewStatus,
    messageErrorCode,
    previewErrorCode,
    mutations,
    overallStatus,
  } = params;

  if (messageErrorCode === 'UNSUPPORTED_STAKE_WITHDRAW_LAYOUT') {
    return 'UNVERIFIABLE (UNSUPPORTED_STAKE_WITHDRAW_LAYOUT): Legacy Stake Withdraw places Clock sysvar at index 2; guarded before Codama could mislabel Clock as Withdraw Authority.';
  }
  if (messageErrorCode === 'UNSUPPORTED_V0_WITH_ALT') {
    return 'UNVERIFIABLE (UNSUPPORTED_V0_WITH_ALT): v0 transaction message contains Address Lookup Tables that cannot be resolved offline.';
  }
  if (mutations.executed && mutations.blindSpotCount > 0) {
    const firstBlind = mutations.findings.find((f) => f.status === 'BLIND_SPOT');
    if (firstBlind) {
      return `BLIND SPOT: ${firstBlind.targetField} changed in tx message (${firstBlind.baselineMessageValue} -> ${firstBlind.mutatedMessageValue}) but Codama preview stayed identical.`;
    }
  }
  if (messageStatus === 'FAIL' && previewStatus === 'PASS') {
    return `BUILDER MISMATCH (${scenario.id}): Message layer FAILED against user intent, while Codama preview faithfully reflected the encoded tx — wallet honest, dApp builder wrong.`;
  }
  if (messageStatus === 'PASS' && previewStatus === 'FAIL') {
    return `PREVIEW DRIFT (${scenario.id}): Transaction message matches user intent, but Codama Clear Signing preview FAILED (${previewErrorCode ?? 'display mismatch or omitted field'}).`;
  }
  if (overallStatus === 'PASS') {
    return mutations.executed
      ? `PASS (${scenario.id}): Message, Codama preview, and ${mutations.findings.length} blind-spot mutation probe(s) all verified.`
      : `PASS (${scenario.id}): Transaction message and Codama Clear Signing preview match user intent.`;
  }
  return `${overallStatus} (${scenario.id}): Message=${messageStatus}, Preview=${previewStatus}, Mutations=${mutations.status}.`;
}

/**
 * Verifies a scenario across three independent layers:
 * 1. Message Layer (User Intent vs Decoded Unsigned Solana Message)
 * 2. Preview Layer (Decoded Message vs Real @codama/dynamic-instructions@1.0.0 Display)
 * 3. Mutation Layer (Optional --mutate blind-spot detection)
 */
export async function verifyScenario(
  scenario: ScenarioFixture,
  options: VerifyScenarioOptions = {},
): Promise<IntentDiffReport> {
  const effectiveFaults: FaultInjection | undefined =
    scenario.faults || options.faults
      ? { ...(scenario.faults ?? {}), ...(options.faults ?? {}) }
      : undefined;

  const baseIdl: RootNode = options.idlOverride
    ? (options.idlOverride as RootNode)
    : loadIdlFromFile(options.idlPathOverride ?? scenario.idlPath, options.baseDir);
  const effectiveIdl = applyIdlFaults(baseIdl, scenario.flow, effectiveFaults);

  const intentMap = buildIntentMap(scenario);
  const timestamp = new Date().toISOString();

  // Build compiled message (or use caller-supplied raw compiled message bytes)
  const messageBytes: Uint8Array =
    options.compiledMessageOverride ??
    (scenario.flow === 'swap.exactIn'
      ? buildSwapExactInMessage(scenario.input, {
          faults: effectiveFaults,
          version: options.messageVersion,
        }).messageBytes
      : buildStakeWithdrawMessage(scenario.input, {
          faults: effectiveFaults,
          version: options.messageVersion,
        }).messageBytes);

  // Layer 1: Decode & verify unsigned Solana transaction message
  const decodedResult = decodeTransactionMessage(messageBytes, scenario.flow);

  if (!decodedResult.ok || !decodedResult.decoded || !decodedResult.instruction) {
    const msgStatus: CheckStatus = decodedResult.status;
    const msgComparisons: FieldComparison[] = [];

    if (decodedResult.errorCode === 'UNSUPPORTED_STAKE_WITHDRAW_LAYOUT') {
      msgComparisons.push({
        field: 'accountLayout',
        label: 'Stake Withdraw Account Layout',
        expected: '[stake, recipient, withdrawAuthority (signer)]',
        actual:
          decodedResult.decoded?.accounts
            .map((a) => `${a.name} (${a.role})`)
            .join(', ') ?? 'Legacy Clock Sysvar Layout',
        status: 'UNVERIFIABLE',
        reason: decodedResult.errorMessage,
      });
    } else if (decodedResult.errorCode) {
      msgComparisons.push({
        field: 'message',
        label: 'Transaction Message Decode',
        expected: 'Valid decodable Solana transaction message',
        actual: decodedResult.errorCode,
        status: msgStatus,
        reason: decodedResult.errorMessage,
      });
    }

    const mutations: IntentDiffReport['mutations'] = {
      executed: false,
      status: options.mutate ? 'UNVERIFIABLE' : 'PASS',
      blindSpotCount: 0,
      findings: [],
    };

    const overallStatus: CheckStatus =
      msgStatus === 'FAIL' ? 'FAIL' : 'UNVERIFIABLE';

    return {
      schemaVersion: '1.0.0',
      scenarioId: scenario.id,
      scenarioTitle: scenario.title,
      flow: scenario.flow,
      timestamp,
      overallStatus,
      exitCode: 1,
      intent: intentMap,
      messageLayer: {
        status: msgStatus,
        decoded: decodedResult.decoded,
        comparisons: msgComparisons,
        errorCode: decodedResult.errorCode,
        errorMessage: decodedResult.errorMessage,
      },
      previewLayer: {
        status: 'UNVERIFIABLE',
        preview: null,
        comparisons: [],
        errorCode: decodedResult.errorCode,
        errorMessage:
          'Preview layer skipped because transaction message could not be safely decoded against the modern IDL.',
      },
      mutations,
      summaryLine: buildSummaryLine({
        scenario,
        messageStatus: msgStatus,
        previewStatus: 'UNVERIFIABLE',
        messageErrorCode: decodedResult.errorCode,
        mutations,
        overallStatus,
      }),
    };
  }

  const decoded = decodedResult.decoded;
  const instruction = decodedResult.instruction;
  const messageComparisons = compareMessageLayer(scenario, decoded);
  const messageStatus: CheckStatus = messageComparisons.every(
    (c) => c.status === 'PASS',
  )
    ? 'PASS'
    : 'FAIL';

  // Layer 2: Independent Clear Signing Preview verification (runs even when messageLayer FAILED!)
  // Compares Codama preview faithfully against the ACTUAL decoded message values + required displayFields.
  const previewResult = await renderInstructionPreview(
    effectiveIdl,
    instruction,
    scenario.flow,
  );

  let previewStatus: CheckStatus;
  const previewComparisons: FieldComparison[] = [];

  if (!previewResult.ok || !previewResult.preview || !previewResult.roles) {
    previewStatus = 'FAIL';
    previewComparisons.push({
      field: 'preview',
      label: 'Codama Clear Signing Preview',
      expected: 'Rendered instruction display with required fields',
      actual: null,
      status: 'FAIL',
      reason: previewResult.errorMessage,
    });
  } else {
    const roles = previewResult.roles;
    const preview = previewResult.preview;

    if (scenario.flow === 'swap.exactIn') {
      const decodedIn = BigInt(decoded.args.amountInAtomic ?? '0');
      const decodedMinOut = BigInt(decoded.args.minAmountOutLamports ?? '0');
      const decodedRecipient =
        decoded.accounts.find((a) => a.name === 'recipient')?.address ?? '';

      for (const fieldName of scenario.expect.displayFields) {
        if (fieldName === 'amountIn') {
          previewComparisons.push(
            comparePreviewAmountRole({
              role: 'amountIn',
              label: 'Amount In (Preview)',
              expectedAtomic: decodedIn,
              expectedDecimals: 6,
              expectedUnit: 'USDC',
              roles,
            }),
          );
        } else if (fieldName === 'minAmountOut') {
          previewComparisons.push(
            comparePreviewAmountRole({
              role: 'minAmountOut',
              label: 'Minimum Output (Preview)',
              expectedAtomic: decodedMinOut,
              expectedDecimals: 9,
              expectedUnit: 'SOL',
              roles,
            }),
          );
        } else if (fieldName === 'recipient') {
          previewComparisons.push(
            comparePreviewAddressRole({
              role: 'recipient',
              label: 'Recipient (Preview)',
              expectedAddress: decodedRecipient,
              roles,
            }),
          );
        }
      }
    } else {
      const decodedLamports = BigInt(decoded.args.amountLamports ?? '0');
      const decodedRecipient =
        decoded.accounts.find((a) => a.name === 'recipient')?.address ?? '';

      for (const fieldName of scenario.expect.displayFields) {
        if (fieldName === 'amount') {
          previewComparisons.push(
            comparePreviewAmountRole({
              role: 'amount',
              label: 'Withdraw Amount (Preview)',
              expectedAtomic: decodedLamports,
              expectedDecimals: 9,
              expectedUnit: 'SOL',
              roles,
            }),
          );
        } else if (fieldName === 'recipient') {
          previewComparisons.push(
            comparePreviewAddressRole({
              role: 'recipient',
              label: 'Recipient (Preview)',
              expectedAddress: decodedRecipient,
              roles,
            }),
          );
        }
      }
    }

    // Check whether any unexpected extra signer in the decoded message is hidden in preview
    const expectedSigners = getExpectedSigners(scenario);
    const extraSigners = getDecodedSigners(decoded).filter(
      (s) => !expectedSigners.includes(s),
    );
    for (const extraSigner of extraSigners) {
      const surfaced = isAddressSurfacedInPreviewFields(preview, extraSigner);
      previewComparisons.push({
        field: 'extraSigner',
        label: 'Extra Signer Visibility (Preview)',
        expected: `Visible signer: ${extraSigner}`,
        actual: surfaced,
        status: surfaced !== null ? 'PASS' : 'FAIL',
        ...(surfaced === null
          ? {
              reason: `Extra signer ${extraSigner} is required by the transaction message but completely invisible in Codama preview (blind spot).`,
            }
          : {}),
      });
    }

    previewStatus = previewComparisons.every((c) => c.status === 'PASS')
      ? 'PASS'
      : 'FAIL';
  }

  // Layer 3: Blind-Spot Mutation Testing (--mutate)
  let mutations: IntentDiffReport['mutations'] = {
    executed: false,
    status: 'PASS',
    blindSpotCount: 0,
    findings: [],
  };

  if (options.mutate) {
    mutations = await mutateScenario(scenario, {
      idlOverride: effectiveIdl,
      faults: effectiveFaults,
      includeExtraSigner: options.includeExtraSigner,
      messageVersion: options.messageVersion,
      baseDir: options.baseDir,
    });
  }

  // Compute overall status & exit code
  const layerStatuses: CheckStatus[] = [
    messageStatus,
    previewStatus,
    mutations.status,
  ];
  let overallStatus: CheckStatus;
  if (layerStatuses.includes('FAIL') || mutations.blindSpotCount > 0) {
    overallStatus = 'FAIL';
  } else if (layerStatuses.includes('UNVERIFIABLE')) {
    overallStatus = 'UNVERIFIABLE';
  } else {
    overallStatus = 'PASS';
  }

  const exitCode: 0 | 1 | 2 = overallStatus === 'PASS' ? 0 : 1;

  return {
    schemaVersion: '1.0.0',
    scenarioId: scenario.id,
    scenarioTitle: scenario.title,
    flow: scenario.flow,
    timestamp,
    overallStatus,
    exitCode,
    intent: intentMap,
    messageLayer: {
      status: messageStatus,
      decoded,
      comparisons: messageComparisons,
    },
    previewLayer: {
      status: previewStatus,
      preview: previewResult.preview,
      comparisons: previewComparisons,
      ...(previewResult.errorCode ? { errorCode: previewResult.errorCode } : {}),
      ...(previewResult.errorMessage
        ? { errorMessage: previewResult.errorMessage }
        : {}),
    },
    mutations,
    summaryLine: buildSummaryLine({
      scenario,
      messageStatus,
      previewStatus,
      previewErrorCode: previewResult.errorCode,
      mutations,
      overallStatus,
    }),
  };
}

/**
 * Loads a scenario fixture file from disk, strictly validates it, and runs verifyScenario.
 */
export async function verifyScenarioFile(
  filePath: string,
  options: VerifyScenarioOptions = {},
): Promise<IntentDiffReport> {
  const scenario = loadScenarioFromFile(filePath, options.baseDir);
  return verifyScenario(scenario, options);
}
