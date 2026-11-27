import {
  AccountRole,
  address,
  blockhash,
  appendTransactionMessageInstructions,
  compileTransactionMessage,
  createTransactionMessage,
  decompileTransactionMessage,
  getCompiledTransactionMessageCodec,
  setTransactionMessageFeePayer,
  setTransactionMessageLifetimeUsingBlockhash,
} from '@solana/kit';
import { buildSwapExactInInstruction, parseSwapExactInInstruction } from './builders/swap-exact-in.js';
import { formatAtomicToDecimal, loadScenarioFromFile, validateAddress } from './scenario.js';
import type {
  Srfc41FlowReport,
  Srfc41InstructionStep,
  Srfc41Options,
} from './types.js';

export const COMPUTE_BUDGET_PROGRAM =
  'ComputeBudget111111111111111111111111111111';
export const ASSOCIATED_TOKEN_PROGRAM =
  'ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL';
export const TOKEN_PROGRAM =
  'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
export const INTENTDIFF_SWAP_PROGRAM =
  '447dM6Dic28gSBAZa8vGSBTwMKLSzo3BxnPmd4ixrewn';

const DEFAULT_UNPLANNED_TARGET =
  'HWNak36NDrCwmJWm3zaDPsyHk4hyc5SXrw43Ekc3s2Ev';

export interface UnsignedInstructionDescriptor {
  index: number;
  programName: string;
  programAddress: string;
  instructionName: string;
  summary: string;
  valueDelta?: {
    asset: string;
    direction: 'out' | 'in' | 'authority';
    amountText: string;
    target?: string;
  };
  /** Declarative fixture marker indicating whether this step is authorized by the user's stated intent. */
  declaredInIntent: boolean;
}

const SCAFFOLDING_ALLOWLIST = new Set([
  `${COMPUTE_BUDGET_PROGRAM}:SetComputeUnitLimit`,
  `${COMPUTE_BUDGET_PROGRAM}:SetComputeUnitPrice`,
  `${ASSOCIATED_TOKEN_PROGRAM}:CreateIdempotent`,
  `${TOKEN_PROGRAM}:CloseTempAccount`,
]);

/**
 * 4-stage transparent sRFC 41 reducer over local unsigned instruction descriptors:
 * 1. Classify each step (scaffolding vs value_flow vs hidden_risk)
 * 2. Strip benign scaffolding instructions
 * 3. Aggregate net user value flows
 * 4. Surface any unplanned transfer or delegate approval as a flagged risk
 */
export function reduceSrfc41Steps(
  scenarioName: string,
  descriptors: readonly UnsignedInstructionDescriptor[],
  intendedRecipient: string,
  intendedProgram = INTENTDIFF_SWAP_PROGRAM,
): Srfc41FlowReport {
  const steps: Srfc41InstructionStep[] = [];
  const netFlows: { asset: string; direction: 'out' | 'in'; amountText: string }[] = [];
  const hiddenRisks: string[] = [];
  let swapSeen = false;

  for (const desc of descriptors) {
    const key = `${desc.programAddress}:${desc.instructionName}`;
    const isScaffolding = SCAFFOLDING_ALLOWLIST.has(key) && desc.declaredInIntent;

    if (isScaffolding) {
      steps.push({
        index: desc.index,
        programName: desc.programName,
        programAddress: desc.programAddress,
        instructionName: desc.instructionName,
        category: 'scaffolding',
        summary: desc.summary,
      });
      continue;
    }

    const isIntendedSwap = !swapSeen && desc.declaredInIntent &&
      desc.programAddress === intendedProgram && desc.instructionName === 'SwapExactIn' &&
      desc.valueDelta?.target === intendedRecipient;
    if (!isIntendedSwap) {
      const riskDetail =
        desc.valueDelta?.direction === 'authority'
          ? `Unplanned token authority approval (${desc.instructionName}) for ${desc.valueDelta.amountText} to unrecognized delegate ${desc.valueDelta.target ?? 'unknown'} outside declared swap intent.`
          : `Unplanned asset transfer (${desc.instructionName}) of ${desc.valueDelta?.amountText ?? 'unknown amount'} ${desc.valueDelta?.asset ?? ''} to unrecognized target ${desc.valueDelta?.target ?? 'unknown'} outside declared swap intent.`;

      hiddenRisks.push(riskDetail);
      steps.push({
        index: desc.index,
        programName: desc.programName,
        programAddress: desc.programAddress,
        instructionName: desc.instructionName,
        category: 'hidden_risk',
        summary: desc.summary,
        ...(desc.valueDelta ? { valueDelta: desc.valueDelta } : {}),
        flaggedRisk: riskDetail,
      });
      continue;
    }

    swapSeen = true;
    steps.push({
      index: desc.index,
      programName: desc.programName,
      programAddress: desc.programAddress,
      instructionName: desc.instructionName,
      category: 'value_flow',
      summary: desc.summary,
      ...(desc.valueDelta ? { valueDelta: desc.valueDelta } : {}),
    });

    if (desc.instructionName === 'SwapExactIn' && desc.valueDelta) {
      // Parse paired out/in amounts from the swap descriptor
      const parts = desc.valueDelta.amountText.split('->').map((p) => p.trim());
      if (parts.length === 2 && parts[0] && parts[1]) {
        netFlows.push({
          asset: 'USDC',
          direction: 'out',
          amountText: parts[0],
        });
        netFlows.push({
          asset: 'SOL',
          direction: 'in',
          amountText: parts[1],
        });
      } else {
        netFlows.push({
          asset: desc.valueDelta.asset,
          direction: desc.valueDelta.direction === 'in' ? 'in' : 'out',
          amountText: desc.valueDelta.amountText,
        });
      }
    } else if (desc.valueDelta && desc.valueDelta.direction !== 'authority') {
      netFlows.push({
        asset: desc.valueDelta.asset,
        direction: desc.valueDelta.direction,
        amountText: desc.valueDelta.amountText,
      });
    }
  }

  const valueFlowCount = steps.filter((s) => s.category === 'value_flow').length;
  const riskCount = hiddenRisks.length;
  const outFlow = netFlows.find((f) => f.direction === 'out');
  const inFlow = netFlows.find((f) => f.direction === 'in');

  const baseSentence =
    outFlow && inFlow
      ? `Swap ${outFlow.amountText} for ${inFlow.amountText} to ${intendedRecipient}`
      : `Execute ${valueFlowCount} declared value-flow instruction(s)`;

  const collapsedSentence =
    riskCount > 0
      ? `${baseSentence} [BLOCKED: +${riskCount} unplanned hidden instruction(s) detected]`
      : baseSentence;

  return {
    scenarioName,
    maliciousInjected: riskCount > 0,
    rawInstructionCount: descriptors.length,
    collapsedIntentCount: valueFlowCount + riskCount,
    collapsedSentence,
    netFlows,
    steps,
    hiddenRisks,
    status: riskCount > 0 ? 'RISK_DETECTED' : 'SAFE_COLLAPSE',
  };
}

/**
 * Local unsigned 5-instruction sRFC 41 flow-collapse demo and unplanned
 * transfer/approval detector (uses inert local fixture risk descriptors only;
 * never constructs or signs real unauthorized transactions).
 */
export function analyzeSrfc41(options: Srfc41Options = {}): Srfc41FlowReport {
  const injectRisk =
    options.injectUnplannedRisk === true || options.injectMalicious === true;
  const riskKind = options.riskKind ?? 'approve';
  const scenario = loadScenarioFromFile('fixtures/swap-usdc-sol.json');
  if (scenario.flow !== 'swap.exactIn') throw new Error('The flow demo requires a swap fixture.');
  const input = scenario.input;
  const swap = buildSwapExactInInstruction({
    ...input,
    amountInUsdc: options.amountInUsdc ?? input.amountInUsdc,
    minAmountOutSol: options.minAmountOutSol ?? input.minAmountOutSol,
    recipient: options.recipient === undefined ? input.recipient : validateAddress(options.recipient, 'recipient'),
  });
  const limit = new Uint8Array(5);
  limit[0] = 2;
  new DataView(limit.buffer).setUint32(1, 200_000, true);
  const price = new Uint8Array(9);
  price[0] = 3;
  new DataView(price.buffer).setBigUint64(1, 1_000n, true);
  const instructions = [
    { programAddress: address(COMPUTE_BUDGET_PROGRAM), data: limit },
    { programAddress: address(COMPUTE_BUDGET_PROGRAM), data: price },
    {
      programAddress: address(ASSOCIATED_TOKEN_PROGRAM),
      data: Uint8Array.of(1),
      accounts: [
        { address: address(input.feePayer), role: AccountRole.WRITABLE_SIGNER },
        { address: address(input.destinationTokenAccount), role: AccountRole.WRITABLE },
        { address: swap.accounts[3]!.address, role: AccountRole.READONLY },
        { address: address('So11111111111111111111111111111111111111112'), role: AccountRole.READONLY },
        { address: address('11111111111111111111111111111111'), role: AccountRole.READONLY },
        { address: address(TOKEN_PROGRAM), role: AccountRole.READONLY },
      ],
    },
    swap,
    {
      programAddress: address(TOKEN_PROGRAM),
      data: Uint8Array.of(9),
      accounts: [
        { address: address(input.destinationTokenAccount), role: AccountRole.WRITABLE },
        { address: swap.accounts[3]!.address, role: AccountRole.WRITABLE },
        { address: address(input.user), role: AccountRole.READONLY_SIGNER },
      ],
    },
  ];
  const withPayer = setTransactionMessageFeePayer(address(input.feePayer), createTransactionMessage({ version: 'legacy' }));
  const message = setTransactionMessageLifetimeUsingBlockhash({ blockhash: blockhash(input.blockhash), lastValidBlockHeight: 0n }, withPayer);
  const compiled = compileTransactionMessage(appendTransactionMessageInstructions(instructions, message));
  const codec = getCompiledTransactionMessageCodec();
  const decoded = decompileTransactionMessage(codec.decode(codec.encode(compiled))).instructions;
  const decodedSwap = decoded[3];
  if (!decodedSwap?.accounts || !decodedSwap.data) throw new Error('The demo swap instruction could not be decoded.');
  const parsed = parseSwapExactInInstruction({ ...decodedSwap, accounts: decodedSwap.accounts, data: decodedSwap.data });
  const recipient = parsed.accounts.recipient.address;
  const amountIn = formatAtomicToDecimal(parsed.data.amountIn, 6, 'USDC');
  const minAmountOut = formatAtomicToDecimal(parsed.data.minAmountOut, 9, 'SOL');
  const unplannedTarget = options.unplannedTarget ?? DEFAULT_UNPLANNED_TARGET;

  const baseSteps: UnsignedInstructionDescriptor[] = [
    {
      index: 0,
      programName: 'ComputeBudget',
      programAddress: decoded[0]!.programAddress,
      instructionName: 'SetComputeUnitLimit',
      summary: 'Set compute unit limit to 200,000 CU (tx scaffolding)',
      declaredInIntent: true,
    },
    {
      index: 1,
      programName: 'ComputeBudget',
      programAddress: decoded[1]!.programAddress,
      instructionName: 'SetComputeUnitPrice',
      summary: 'Set priority fee to 1,000 micro-lamports/CU (tx scaffolding)',
      declaredInIntent: true,
    },
    {
      index: 2,
      programName: 'AssociatedTokenAccount',
      programAddress: decoded[2]!.programAddress,
      instructionName: 'CreateIdempotent',
      summary: 'Ensure destination ATA exists idempotently (tx scaffolding)',
      declaredInIntent: true,
    },
    {
      index: 3,
      programName: 'IntentDiffSwap',
      programAddress: parsed.programAddress,
      instructionName: 'SwapExactIn',
      summary: `Swap ${amountIn} for at least ${minAmountOut} to ${recipient}`,
      valueDelta: {
        asset: 'USDC/SOL',
        direction: 'out',
        amountText: `${amountIn} -> at least ${minAmountOut}`,
        target: recipient,
      },
      declaredInIntent: true,
    },
  ];

  if (!injectRisk) {
    baseSteps.push({
      index: 4,
      programName: 'TokenProgram',
      programAddress: decoded[4]!.programAddress,
      instructionName: 'CloseTempAccount',
      summary: 'Close temporary WSOL account and return rent to user (tx scaffolding)',
      declaredInIntent: true,
    });
  } else if (riskKind === 'transfer') {
    // Inert fixture risk descriptor representing an unplanned SPL transfer
    baseSteps.push({
      index: 4,
      programName: 'TokenProgram',
      programAddress: TOKEN_PROGRAM,
      instructionName: 'Transfer',
      summary: `[Inert Risk Descriptor] Unplanned transfer of 500 USDC to ${unplannedTarget}`,
      valueDelta: {
        asset: 'USDC',
        direction: 'out',
        amountText: '500 USDC',
        target: unplannedTarget,
      },
      declaredInIntent: false,
    });
  } else {
    // Inert fixture risk descriptor representing an unplanned SPL delegate approval
    baseSteps.push({
      index: 4,
      programName: 'TokenProgram',
      programAddress: TOKEN_PROGRAM,
      instructionName: 'Approve',
      summary: `[Inert Risk Descriptor] Unplanned delegate approval (unlimited USDC) to ${unplannedTarget}`,
      valueDelta: {
        asset: 'USDC',
        direction: 'authority',
        amountText: 'UNLIMITED USDC allowance',
        target: unplannedTarget,
      },
      declaredInIntent: false,
    });
  }

  const scenarioName = injectRisk
    ? `sRFC 41 5-Ix Swap Flow + Unplanned ${riskKind === 'transfer' ? 'Transfer' : 'Approval'} Descriptor`
    : 'sRFC 41 Clean 5-Ix Swap Flow (5 Instructions -> 1 Net Intent)';

  return reduceSrfc41Steps(scenarioName, baseSteps, recipient, parsed.programAddress);
}
