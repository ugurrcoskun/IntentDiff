import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  address,
  assertIsAddress,
  assertIsBlockhash,
  blockhash,
  type Address,
  type Blockhash,
} from '@solana/kit';
import type { RootNode } from 'codama';
import type {
  FaultInjection,
  FlowKind,
  ScenarioFixture,
  StakeWithdrawScenario,
  SwapExactInScenario,
} from './types.js';

export const MAX_U64 = (1n << 64n) - 1n;

export class ScenarioValidationError extends Error {
  readonly code: string;

  constructor(message: string, code = 'INVALID_SCENARIO') {
    super(message);
    this.name = 'ScenarioValidationError';
    this.code = code;
  }
}

const STRICT_DECIMAL_RE = /^\d+(?:\.\d+)?$/;
const STRICT_UINT_RE = /^\d+$/;

/**
 * Strictly converts a non-negative base-10 decimal string into atomic BigInt units
 * without any floating-point conversion.
 */
export function parseDecimalToAtomic(
  raw: unknown,
  decimals: number,
  fieldName: string,
  options: { allowZero?: boolean } = {},
): bigint {
  if (typeof raw !== 'string') {
    throw new ScenarioValidationError(
      `${fieldName} must be a decimal string, received ${typeof raw}`,
      'INVALID_DECIMAL',
    );
  }
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 18) {
    throw new ScenarioValidationError(
      `Invalid decimals (${decimals}) for ${fieldName}`,
      'INVALID_DECIMALS',
    );
  }
  if (raw.trim() !== raw || !STRICT_DECIMAL_RE.test(raw)) {
    throw new ScenarioValidationError(
      `${fieldName} must be a strict non-negative base-10 decimal string (no whitespace, sign, or exponent), received "${raw}"`,
      'INVALID_DECIMAL',
    );
  }

  const parts = raw.split('.');
  const wholePart = parts[0] ?? '0';
  const fracPart = parts[1] ?? '';

  if (fracPart.length > decimals) {
    throw new ScenarioValidationError(
      `${fieldName} ("${raw}") has ${fracPart.length} fractional digits, exceeding max ${decimals}`,
      'PRECISION_OVERFLOW',
    );
  }

  const paddedFrac = fracPart.padEnd(decimals, '0');
  const combined = `${wholePart}${paddedFrac}`;
  const value = BigInt(combined);

  if (value > MAX_U64) {
    throw new ScenarioValidationError(
      `${fieldName} ("${raw}") exceeds u64 max (${MAX_U64.toString()})`,
      'U64_OVERFLOW',
    );
  }
  if (!options.allowZero && value === 0n) {
    throw new ScenarioValidationError(
      `${fieldName} ("${raw}") must be greater than zero`,
      'ZERO_AMOUNT',
    );
  }

  return value;
}

/**
 * Formats an atomic BigInt amount into a canonical decimal string (trimming trailing fractional zeros).
 */
export function formatAtomicToDecimal(
  atomic: bigint,
  decimals: number,
  unit?: string,
): string {
  if (atomic < 0n) {
    throw new ScenarioValidationError(
      `Atomic value must be non-negative, received ${atomic.toString()}`,
      'NEGATIVE_AMOUNT',
    );
  }
  if (!Number.isInteger(decimals) || decimals < 0) {
    throw new ScenarioValidationError(
      `Invalid decimals (${decimals})`,
      'INVALID_DECIMALS',
    );
  }

  let formatted: string;
  if (decimals === 0) {
    formatted = atomic.toString();
  } else {
    const scale = 10n ** BigInt(decimals);
    const whole = atomic / scale;
    const remainder = atomic % scale;
    if (remainder === 0n) {
      formatted = whole.toString();
    } else {
      const frac = remainder
        .toString()
        .padStart(decimals, '0')
        .replace(/0+$/, '');
      formatted = `${whole.toString()}.${frac}`;
    }
  }

  return unit ? `${formatted} ${unit}` : formatted;
}

/**
 * Strictly validates an unsigned 64-bit integer represented as a base-10 string.
 */
export function parseStrictU64String(
  raw: unknown,
  fieldName: string,
  options: { allowZero?: boolean } = {},
): bigint {
  if (typeof raw !== 'string') {
    throw new ScenarioValidationError(
      `${fieldName} must be an integer string, received ${typeof raw}`,
      'INVALID_U64',
    );
  }
  if (raw.trim() !== raw || !STRICT_UINT_RE.test(raw)) {
    throw new ScenarioValidationError(
      `${fieldName} must contain only base-10 digits (0-9), received "${raw}"`,
      'INVALID_U64',
    );
  }
  const value = BigInt(raw);
  if (value > MAX_U64) {
    throw new ScenarioValidationError(
      `${fieldName} ("${raw}") exceeds u64 max (${MAX_U64.toString()})`,
      'U64_OVERFLOW',
    );
  }
  if (!options.allowZero && value === 0n) {
    throw new ScenarioValidationError(
      `${fieldName} must be greater than zero`,
      'ZERO_AMOUNT',
    );
  }
  return value;
}

/**
 * Strictly validates a Solana Base58 address using @solana/kit.
 */
export function validateAddress(raw: unknown, fieldName: string): Address {
  if (typeof raw !== 'string' || raw.length === 0) {
    throw new ScenarioValidationError(
      `${fieldName} must be a non-empty Solana base58 address string`,
      'INVALID_ADDRESS',
    );
  }
  if (raw !== raw.trim()) {
    throw new ScenarioValidationError(
      `${fieldName} must not contain leading or trailing whitespace`,
      'INVALID_ADDRESS',
    );
  }
  try {
    assertIsAddress(raw);
    return address(raw);
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    throw new ScenarioValidationError(
      `${fieldName} is not a valid Solana base58 address ("${raw}"): ${detail}`,
      'INVALID_ADDRESS',
    );
  }
}

/**
 * Strictly validates a Solana recent blockhash string using @solana/kit.
 */
export function validateBlockhash(raw: unknown, fieldName: string): Blockhash {
  if (typeof raw !== 'string' || raw.length === 0) {
    throw new ScenarioValidationError(
      `${fieldName} must be a non-empty Solana blockhash string`,
      'INVALID_BLOCKHASH',
    );
  }
  if (raw !== raw.trim()) {
    throw new ScenarioValidationError(
      `${fieldName} must not contain leading or trailing whitespace`,
      'INVALID_BLOCKHASH',
    );
  }
  try {
    assertIsBlockhash(raw);
    return blockhash(raw);
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    throw new ScenarioValidationError(
      `${fieldName} is not a valid Solana blockhash ("${raw}"): ${detail}`,
      'INVALID_BLOCKHASH',
    );
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function requireNonEmptyString(value: unknown, fieldName: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new ScenarioValidationError(
      `${fieldName} must be a non-empty string`,
      'INVALID_STRING',
    );
  }
  return value;
}

function requireStringArray(value: unknown, fieldName: string): string[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new ScenarioValidationError(
      `${fieldName} must be a non-empty string array`,
      'INVALID_ARRAY',
    );
  }
  return value.map((item, idx) =>
    requireNonEmptyString(item, `${fieldName}[${idx}]`),
  );
}

function validateFaultInjection(
  raw: unknown,
  fieldName: string,
): FaultInjection | undefined {
  if (raw === undefined) {
    return undefined;
  }
  if (!isPlainObject(raw)) {
    throw new ScenarioValidationError(
      `${fieldName} must be an object`,
      'INVALID_FAULTS',
    );
  }

  const faults: FaultInjection = {};
  if (raw.builderWrongMinOutSol !== undefined) {
    parseDecimalToAtomic(
      raw.builderWrongMinOutSol,
      9,
      `${fieldName}.builderWrongMinOutSol`,
    );
    faults.builderWrongMinOutSol = raw.builderWrongMinOutSol as string;
  }
  if (raw.builderWrongAmountSol !== undefined) {
    parseDecimalToAtomic(
      raw.builderWrongAmountSol,
      9,
      `${fieldName}.builderWrongAmountSol`,
    );
    faults.builderWrongAmountSol = raw.builderWrongAmountSol as string;
  }
  if (raw.idlWrongDecimals !== undefined) {
    if (
      typeof raw.idlWrongDecimals !== 'number' ||
      !Number.isInteger(raw.idlWrongDecimals) ||
      raw.idlWrongDecimals < 0 ||
      raw.idlWrongDecimals > 18
    ) {
      throw new ScenarioValidationError(
        `${fieldName}.idlWrongDecimals must be an integer between 0 and 18`,
        'INVALID_FAULTS',
      );
    }
    faults.idlWrongDecimals = raw.idlWrongDecimals;
  }
  if (raw.idlHideField !== undefined) {
    if (
      raw.idlHideField !== 'minAmountOut' &&
      raw.idlHideField !== 'recipient' &&
      raw.idlHideField !== 'amount'
    ) {
      throw new ScenarioValidationError(
        `${fieldName}.idlHideField must be one of "minAmountOut" | "recipient" | "amount"`,
        'INVALID_FAULTS',
      );
    }
    faults.idlHideField = raw.idlHideField;
  }
  if (raw.injectLegacyStakeClockLayout !== undefined) {
    if (typeof raw.injectLegacyStakeClockLayout !== 'boolean') {
      throw new ScenarioValidationError(
        `${fieldName}.injectLegacyStakeClockLayout must be a boolean`,
        'INVALID_FAULTS',
      );
    }
    faults.injectLegacyStakeClockLayout = raw.injectLegacyStakeClockLayout;
  }
  if (raw.injectExtraSigner !== undefined) {
    validateAddress(raw.injectExtraSigner, `${fieldName}.injectExtraSigner`);
    faults.injectExtraSigner = raw.injectExtraSigner as string;
  }

  return faults;
}

/**
 * Validates a raw parsed JSON object as a strict ScenarioFixture.
 */
export function validateScenario(
  raw: unknown,
  sourceLabel = 'scenario',
): ScenarioFixture {
  if (!isPlainObject(raw)) {
    throw new ScenarioValidationError(
      `${sourceLabel} must be a JSON object`,
      'INVALID_SCENARIO',
    );
  }

  const id = requireNonEmptyString(raw.id, `${sourceLabel}.id`);
  const title = requireNonEmptyString(raw.title, `${sourceLabel}.title`);
  const flow = raw.flow;
  const idlPath = requireNonEmptyString(raw.idlPath, `${sourceLabel}.idlPath`);

  const description =
    raw.description !== undefined
      ? requireNonEmptyString(raw.description, `${sourceLabel}.description`)
      : undefined;
  const reference =
    raw.reference !== undefined
      ? requireNonEmptyString(raw.reference, `${sourceLabel}.reference`)
      : undefined;
  const faults = validateFaultInjection(raw.faults, `${sourceLabel}.faults`);

  if (!isPlainObject(raw.input)) {
    throw new ScenarioValidationError(
      `${sourceLabel}.input must be an object`,
      'INVALID_INPUT',
    );
  }
  if (!isPlainObject(raw.expect)) {
    throw new ScenarioValidationError(
      `${sourceLabel}.expect must be an object`,
      'INVALID_EXPECT',
    );
  }

  if (flow === 'swap.exactIn') {
    const inp = raw.input;
    const exp = raw.expect;

    const programAddress = validateAddress(
      inp.programAddress,
      `${sourceLabel}.input.programAddress`,
    );
    parseDecimalToAtomic(inp.amountInUsdc, 6, `${sourceLabel}.input.amountInUsdc`);
    parseDecimalToAtomic(
      inp.minAmountOutSol,
      9,
      `${sourceLabel}.input.minAmountOutSol`,
    );
    const user = validateAddress(inp.user, `${sourceLabel}.input.user`);
    const sourceTokenAccount = validateAddress(
      inp.sourceTokenAccount,
      `${sourceLabel}.input.sourceTokenAccount`,
    );
    const destinationTokenAccount = validateAddress(
      inp.destinationTokenAccount,
      `${sourceLabel}.input.destinationTokenAccount`,
    );
    const recipient = validateAddress(
      inp.recipient,
      `${sourceLabel}.input.recipient`,
    );
    const pool = validateAddress(inp.pool, `${sourceLabel}.input.pool`);
    const feePayer = validateAddress(
      inp.feePayer,
      `${sourceLabel}.input.feePayer`,
    );
    const bh = validateBlockhash(inp.blockhash, `${sourceLabel}.input.blockhash`);

    const expectProgram = validateAddress(
      exp.program,
      `${sourceLabel}.expect.program`,
    );
    if (exp.instruction !== 'swapExactIn') {
      throw new ScenarioValidationError(
        `${sourceLabel}.expect.instruction must be "swapExactIn"`,
        'INVALID_EXPECT',
      );
    }
    parseStrictU64String(
      exp.amountInAtomic,
      `${sourceLabel}.expect.amountInAtomic`,
    );
    parseStrictU64String(
      exp.minAmountOutLamports,
      `${sourceLabel}.expect.minAmountOutLamports`,
    );
    const expectRecipient = validateAddress(
      exp.recipient,
      `${sourceLabel}.expect.recipient`,
    );
    const displayFields = requireStringArray(
      exp.displayFields,
      `${sourceLabel}.expect.displayFields`,
    );

    let mutations: SwapExactInScenario['mutations'];
    if (raw.mutations !== undefined) {
      if (!isPlainObject(raw.mutations)) {
        throw new ScenarioValidationError(
          `${sourceLabel}.mutations must be an object`,
          'INVALID_MUTATIONS',
        );
      }
      mutations = {};
      if (raw.mutations.amountInUsdc !== undefined) {
        parseDecimalToAtomic(
          raw.mutations.amountInUsdc,
          6,
          `${sourceLabel}.mutations.amountInUsdc`,
        );
        mutations.amountInUsdc = raw.mutations.amountInUsdc as string;
      }
      if (raw.mutations.minAmountOutSol !== undefined) {
        parseDecimalToAtomic(
          raw.mutations.minAmountOutSol,
          9,
          `${sourceLabel}.mutations.minAmountOutSol`,
        );
        mutations.minAmountOutSol = raw.mutations.minAmountOutSol as string;
      }
      if (raw.mutations.recipient !== undefined) {
        mutations.recipient = validateAddress(
          raw.mutations.recipient,
          `${sourceLabel}.mutations.recipient`,
        );
      }
      if (raw.mutations.extraSigner !== undefined) {
        mutations.extraSigner = validateAddress(
          raw.mutations.extraSigner,
          `${sourceLabel}.mutations.extraSigner`,
        );
      }
    }

    const scenario: SwapExactInScenario = {
      id,
      title,
      flow: 'swap.exactIn',
      idlPath,
      ...(description ? { description } : {}),
      ...(reference ? { reference } : {}),
      input: {
        programAddress,
        amountInUsdc: inp.amountInUsdc as string,
        minAmountOutSol: inp.minAmountOutSol as string,
        user,
        sourceTokenAccount,
        destinationTokenAccount,
        recipient,
        pool,
        feePayer,
        blockhash: bh,
      },
      expect: {
        program: expectProgram,
        instruction: 'swapExactIn',
        amountInAtomic: exp.amountInAtomic as string,
        minAmountOutLamports: exp.minAmountOutLamports as string,
        recipient: expectRecipient,
        displayFields,
      },
      ...(mutations ? { mutations } : {}),
      ...(faults ? { faults } : {}),
    };
    return scenario;
  }

  if (flow === 'stake.withdraw') {
    const inp = raw.input;
    const exp = raw.expect;

    parseDecimalToAtomic(inp.amountSol, 9, `${sourceLabel}.input.amountSol`);
    const stake = validateAddress(inp.stake, `${sourceLabel}.input.stake`);
    const recipient = validateAddress(
      inp.recipient,
      `${sourceLabel}.input.recipient`,
    );
    const withdrawAuthority = validateAddress(
      inp.withdrawAuthority,
      `${sourceLabel}.input.withdrawAuthority`,
    );
    const lockupAuthority =
      inp.lockupAuthority !== undefined
        ? validateAddress(
            inp.lockupAuthority,
            `${sourceLabel}.input.lockupAuthority`,
          )
        : undefined;
    const feePayer = validateAddress(
      inp.feePayer,
      `${sourceLabel}.input.feePayer`,
    );
    const bh = validateBlockhash(inp.blockhash, `${sourceLabel}.input.blockhash`);

    const expectProgram = validateAddress(
      exp.program,
      `${sourceLabel}.expect.program`,
    );
    if (exp.instruction !== 'withdraw') {
      throw new ScenarioValidationError(
        `${sourceLabel}.expect.instruction must be "withdraw"`,
        'INVALID_EXPECT',
      );
    }
    parseStrictU64String(
      exp.amountLamports,
      `${sourceLabel}.expect.amountLamports`,
    );
    const expectRecipient = validateAddress(
      exp.recipient,
      `${sourceLabel}.expect.recipient`,
    );
    const displayFields = requireStringArray(
      exp.displayFields,
      `${sourceLabel}.expect.displayFields`,
    );

    let mutations: StakeWithdrawScenario['mutations'];
    if (raw.mutations !== undefined) {
      if (!isPlainObject(raw.mutations)) {
        throw new ScenarioValidationError(
          `${sourceLabel}.mutations must be an object`,
          'INVALID_MUTATIONS',
        );
      }
      mutations = {};
      if (raw.mutations.amountSol !== undefined) {
        parseDecimalToAtomic(
          raw.mutations.amountSol,
          9,
          `${sourceLabel}.mutations.amountSol`,
        );
        mutations.amountSol = raw.mutations.amountSol as string;
      }
      if (raw.mutations.recipient !== undefined) {
        mutations.recipient = validateAddress(
          raw.mutations.recipient,
          `${sourceLabel}.mutations.recipient`,
        );
      }
      if (raw.mutations.extraSigner !== undefined) {
        mutations.extraSigner = validateAddress(
          raw.mutations.extraSigner,
          `${sourceLabel}.mutations.extraSigner`,
        );
      }
    }

    const scenario: StakeWithdrawScenario = {
      id,
      title,
      flow: 'stake.withdraw',
      idlPath,
      ...(description ? { description } : {}),
      ...(reference ? { reference } : {}),
      input: {
        amountSol: inp.amountSol as string,
        stake,
        recipient,
        withdrawAuthority,
        ...(lockupAuthority ? { lockupAuthority } : {}),
        feePayer,
        blockhash: bh,
      },
      expect: {
        program: expectProgram,
        instruction: 'withdraw',
        amountLamports: exp.amountLamports as string,
        recipient: expectRecipient,
        displayFields,
      },
      ...(mutations ? { mutations } : {}),
      ...(faults ? { faults } : {}),
    };
    return scenario;
  }

  throw new ScenarioValidationError(
    `${sourceLabel}.flow must be "swap.exactIn" or "stake.withdraw", received "${String(flow)}"`,
    'UNSUPPORTED_FLOW',
  );
}

/**
 * Resolves a workspace-relative path (such as "fixtures/swap.idl.json") reliably whether
 * invoked from the monorepo root, packages/core, or apps/web.
 */
export function resolveProjectPath(
  targetPath: string,
  baseDir?: string,
): string {
  if (path.isAbsolute(targetPath)) {
    return targetPath;
  }

  const candidates: string[] = [];
  if (baseDir) {
    candidates.push(path.resolve(baseDir, targetPath));
  }
  candidates.push(path.resolve(process.cwd(), targetPath));

  // Walk up from process.cwd() up to 4 levels
  let dir = process.cwd();
  for (let i = 0; i < 4; i++) {
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
    candidates.push(path.resolve(dir, targetPath));
  }

  // Also resolve relative to this module's monorepo root (packages/core/src -> ../../../)
  const moduleDir = path.dirname(fileURLToPath(import.meta.url));
  const repoRootFromModule = path.resolve(moduleDir, '..', '..', '..');
  candidates.push(path.resolve(repoRootFromModule, targetPath));

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }

  // Fallback to cwd resolution so caller gets a clear ENOENT path
  return path.resolve(baseDir ?? process.cwd(), targetPath);
}

export function loadScenarioFromFile(
  filePath: string,
  baseDir?: string,
): ScenarioFixture {
  const resolved = resolveProjectPath(filePath, baseDir);
  let rawText: string;
  try {
    rawText = fs.readFileSync(resolved, 'utf8');
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    throw new ScenarioValidationError(
      `Failed to read scenario file "${resolved}": ${detail}`,
      'FILE_READ_ERROR',
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    throw new ScenarioValidationError(
      `Malformed JSON in scenario file "${resolved}": ${detail}`,
      'INVALID_JSON',
    );
  }

  return validateScenario(parsed, path.basename(resolved));
}

export function loadIdlFromFile(idlPath: string, baseDir?: string): RootNode {
  const resolved = resolveProjectPath(idlPath, baseDir);
  let rawText: string;
  try {
    rawText = fs.readFileSync(resolved, 'utf8');
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    throw new ScenarioValidationError(
      `Failed to read IDL file "${resolved}": ${detail}`,
      'IDL_READ_ERROR',
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    throw new ScenarioValidationError(
      `Malformed JSON in IDL file "${resolved}": ${detail}`,
      'INVALID_IDL_JSON',
    );
  }

  if (
    !isPlainObject(parsed) ||
    parsed.kind !== 'rootNode' ||
    !isPlainObject(parsed.program)
  ) {
    throw new ScenarioValidationError(
      `IDL file "${resolved}" is not a valid Codama rootNode`,
      'INVALID_IDL_SCHEMA',
    );
  }

  return parsed as unknown as RootNode;
}

export function cloneIdl(idl: RootNode): RootNode {
  return structuredClone(idl);
}

interface MutableIdlNode {
  [key: string]: unknown;
}

/**
 * Applies structured IDL fault injections (wrong decimals or skip:'always' field hiding)
 * on a deep clone of the Codama RootNode so real @codama/dynamic-instructions renders the fault.
 */
export function applyIdlFaults(
  idl: RootNode,
  flow: FlowKind,
  faults?: FaultInjection,
): RootNode {
  const cloned = cloneIdl(idl);
  if (!faults) {
    return cloned;
  }

  const root = cloned as unknown as MutableIdlNode;
  const program = root.program as MutableIdlNode | undefined;
  const instructions = program?.instructions as MutableIdlNode[] | undefined;
  if (!Array.isArray(instructions)) {
    return cloned;
  }

  const targetIxName = flow === 'swap.exactIn' ? 'swapExactIn' : 'withdraw';
  const ix = instructions.find((entry) => entry.name === targetIxName);
  if (!ix) {
    return cloned;
  }

  const args = (ix.arguments as MutableIdlNode[] | undefined) ?? [];
  const accounts = (ix.accounts as MutableIdlNode[] | undefined) ?? [];

  if (faults.idlWrongDecimals !== undefined) {
    const targetArgName = flow === 'swap.exactIn' ? 'minAmountOut' : 'args';
    const arg = args.find((a) => a.name === targetArgName);
    const typeNode = arg?.type as MutableIdlNode | undefined;
    const displayNode = typeNode?.display as MutableIdlNode | undefined;
    if (displayNode && displayNode.kind === 'amountNumberDisplayNode') {
      displayNode.decimals = {
        kind: 'numberValueNode',
        number: faults.idlWrongDecimals,
      };
    }
  }

  if (faults.idlHideField !== undefined) {
    const hideField = faults.idlHideField;
    const ixDisplay = ix.display as MutableIdlNode | undefined;

    if (hideField === 'minAmountOut' && flow === 'swap.exactIn') {
      const arg = args.find((a) => a.name === 'minAmountOut');
      if (arg) {
        const existingDisplay = (arg.display as MutableIdlNode | undefined) ?? {
          kind: 'structFieldDisplayNode',
        };
        arg.display = { ...existingDisplay, skip: 'always' };
      }
      if (ixDisplay && typeof ixDisplay.interpolatedIntent === 'string') {
        ixDisplay.interpolatedIntent = ixDisplay.interpolatedIntent
          .replace(/\s*for at least \$\{data\.minAmountOut\}/g, '')
          .replace(/\$\{data\.minAmountOut\}/g, '')
          .replace(/\s{2,}/g, ' ')
          .trim();
      }
    } else if (hideField === 'amount' && flow === 'stake.withdraw') {
      const arg = args.find((a) => a.name === 'args');
      if (arg) {
        const existingDisplay = (arg.display as MutableIdlNode | undefined) ?? {
          kind: 'structFieldDisplayNode',
        };
        arg.display = { ...existingDisplay, skip: 'always' };
      }
      if (ixDisplay && typeof ixDisplay.interpolatedIntent === 'string') {
        ixDisplay.interpolatedIntent = ixDisplay.interpolatedIntent
          .replace(/\$\{data\.args\}\s*/g, '')
          .replace(/\s{2,}/g, ' ')
          .trim();
      }
    } else if (hideField === 'recipient') {
      const acc = accounts.find((a) => a.name === 'recipient');
      if (acc) {
        const existingDisplay = (acc.display as MutableIdlNode | undefined) ?? {
          kind: 'instructionAccountDisplayNode',
        };
        acc.display = { ...existingDisplay, skip: 'always' };
      }
      if (ixDisplay && typeof ixDisplay.interpolatedIntent === 'string') {
        ixDisplay.interpolatedIntent = ixDisplay.interpolatedIntent
          .replace(/\s*to \$\{accounts\.recipient\}/g, '')
          .replace(/\$\{accounts\.recipient\}/g, '')
          .replace(/\s{2,}/g, ' ')
          .trim();
      }
    }
  }

  return cloned;
}
