import type {
  AnalyzeRequestPayload,
  FaultInjection,
  FlowKind,
  Srfc41RequestPayload,
} from './types';

const MAX_BODY_BYTES = 262_144; // 256 KiB ceiling (stake.idl.json is ~60 KiB)
const BASE58_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const DECIMAL_RE = /^\d+(?:\.\d{1,9})?$/;
const SAFE_ID_RE = /^[a-zA-Z0-9._-]{1,64}$/;

const ALLOWED_FLOWS = new Set<FlowKind>(['swap.exactIn', 'stake.withdraw']);
const ALLOWED_HIDE_FIELDS = new Set(['minAmountOut', 'recipient', 'amount']);
const FORBIDDEN_PATH_KEYS = new Set([
  'idlPath',
  'idlPathOverride',
  'fixturePath',
  'baseDir',
  'modulePath',
  'filePath',
  'module',
  'path',
  'cwd',
]);

const SWAP_AMOUNT_KEYS = new Set(['amountInUsdc', 'minAmountOutSol']);
const SWAP_ADDRESS_KEYS = new Set([
  'programAddress',
  'user',
  'sourceTokenAccount',
  'destinationTokenAccount',
  'recipient',
  'pool',
  'feePayer',
  'blockhash',
]);

const STAKE_AMOUNT_KEYS = new Set(['amountSol']);
const STAKE_ADDRESS_KEYS = new Set([
  'stake',
  'recipient',
  'withdrawAuthority',
  'lockupAuthority',
  'feePayer',
  'blockhash',
]);

export class PayloadValidationError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = 'PayloadValidationError';
    this.statusCode = statusCode;
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    Object.getPrototypeOf(value) === Object.prototype
  );
}

function assertNoForbiddenPathKeys(obj: Record<string, unknown>, context: string): void {
  for (const key of Object.keys(obj)) {
    if (FORBIDDEN_PATH_KEYS.has(key)) {
      throw new PayloadValidationError(
        `Forbidden path/module field "${key}" in ${context}. Arbitrary file or module selection is not permitted.`,
      );
    }
  }
}

export async function readValidatedJsonBody(request: Request): Promise<Record<string, unknown>> {
  if (!request.body) return {};
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let bytes = 0;

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_BODY_BYTES) {
        void reader.cancel().catch(() => {});
        throw new PayloadValidationError(`Request body exceeds ${MAX_BODY_BYTES} bytes.`, 413);
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const rawText = Buffer.concat(chunks, bytes).toString('utf8');
  if (!rawText.trim()) {
    return {};
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new PayloadValidationError('Malformed JSON payload.');
  }
  if (!isPlainObject(parsed)) {
    throw new PayloadValidationError('Request payload must be a JSON object.');
  }
  assertNoForbiddenPathKeys(parsed, 'request body');
  return parsed;
}

export function validateFlow(value: unknown): FlowKind {
  if (typeof value !== 'string' || !ALLOWED_FLOWS.has(value as FlowKind)) {
    throw new PayloadValidationError(
      'Field "flow" must be either "swap.exactIn" or "stake.withdraw".',
    );
  }
  return value as FlowKind;
}

export function validatePresetId(value: unknown): string {
  if (typeof value !== 'string' || !SAFE_ID_RE.test(value)) {
    throw new PayloadValidationError(
      'Field "presetId" must be a valid preset identifier (alphanumeric, -, _, .).',
    );
  }
  return value;
}

function validateInputMap(
  raw: unknown,
  flow: FlowKind,
  context: string,
): Record<string, string> {
  if (!isPlainObject(raw)) {
    throw new PayloadValidationError(`Field "${context}" must be an object.`);
  }
  assertNoForbiddenPathKeys(raw, context);

  const amountKeys = flow === 'swap.exactIn' ? SWAP_AMOUNT_KEYS : STAKE_AMOUNT_KEYS;
  const addrKeys = flow === 'swap.exactIn' ? SWAP_ADDRESS_KEYS : STAKE_ADDRESS_KEYS;
  const validated: Record<string, string> = {};

  for (const [key, val] of Object.entries(raw)) {
    if (typeof val !== 'string') {
      throw new PayloadValidationError(`${context}.${key} must be a string.`);
    }
    if (amountKeys.has(key)) {
      if (!DECIMAL_RE.test(val.trim())) {
        throw new PayloadValidationError(
          `${context}.${key} must be a valid positive decimal string (up to 9 fractional digits).`,
        );
      }
      validated[key] = val.trim();
    } else if (addrKeys.has(key)) {
      if (!BASE58_RE.test(val.trim())) {
        throw new PayloadValidationError(
          `${context}.${key} must be a valid base58 Solana address/blockhash.`,
        );
      }
      validated[key] = val.trim();
    } else {
      throw new PayloadValidationError(
        `Unknown field "${key}" in ${context} for flow "${flow}".`,
      );
    }
  }

  return validated;
}

function validateFaults(raw: unknown): FaultInjection {
  if (!isPlainObject(raw)) {
    throw new PayloadValidationError('Field "faults" must be an object.');
  }
  assertNoForbiddenPathKeys(raw, 'faults');

  const faults: FaultInjection = {};
  for (const [key, val] of Object.entries(raw)) {
    if (val === undefined || val === null) continue;

    switch (key) {
      case 'builderWrongMinOutSol':
        if (typeof val !== 'string' || !DECIMAL_RE.test(val.trim())) {
          throw new PayloadValidationError(
            'faults.builderWrongMinOutSol must be a valid decimal string.',
          );
        }
        faults.builderWrongMinOutSol = val.trim();
        break;
      case 'builderWrongAmountSol':
        if (typeof val !== 'string' || !DECIMAL_RE.test(val.trim())) {
          throw new PayloadValidationError(
            'faults.builderWrongAmountSol must be a valid decimal string.',
          );
        }
        faults.builderWrongAmountSol = val.trim();
        break;
      case 'idlWrongDecimals':
        if (typeof val !== 'number' || !Number.isInteger(val) || val < 0 || val > 18) {
          throw new PayloadValidationError(
            'faults.idlWrongDecimals must be an integer between 0 and 18.',
          );
        }
        faults.idlWrongDecimals = val;
        break;
      case 'idlHideField':
        if (typeof val !== 'string' || !ALLOWED_HIDE_FIELDS.has(val)) {
          throw new PayloadValidationError(
            'faults.idlHideField must be "minAmountOut", "recipient", or "amount".',
          );
        }
        faults.idlHideField = val as FaultInjection['idlHideField'];
        break;
      case 'injectLegacyStakeClockLayout':
        if (typeof val !== 'boolean') {
          throw new PayloadValidationError(
            'faults.injectLegacyStakeClockLayout must be a boolean.',
          );
        }
        faults.injectLegacyStakeClockLayout = val;
        break;
      case 'injectExtraSigner':
        if (typeof val !== 'string' || !BASE58_RE.test(val.trim())) {
          throw new PayloadValidationError(
            'faults.injectExtraSigner must be a valid base58 Solana public key.',
          );
        }
        faults.injectExtraSigner = val.trim();
        break;
      default:
        throw new PayloadValidationError(`Unknown fault key "${key}".`);
    }
  }
  return faults;
}

function validateCustomIdl(raw: unknown): Record<string, unknown> {
  if (!isPlainObject(raw)) {
    throw new PayloadValidationError('Field "customIdl" must be a JSON object.');
  }
  if (raw.kind !== 'rootNode' || !isPlainObject(raw.program)) {
    throw new PayloadValidationError(
      'Field "customIdl" must be a Codama rootNode IDL object with a "program" node.',
    );
  }

  let visited = 0;
  function visit(value: unknown, depth: number): void {
    if (++visited > 10_000 || depth > 20) {
      throw new PayloadValidationError('Custom IDL exceeds the supported size or nesting depth.');
    }
    if (Array.isArray(value)) {
      for (const item of value) visit(item, depth + 1);
    } else if (isPlainObject(value)) {
      if (value.kind === 'amountNumberDisplayNode' && value.decimals !== undefined) {
        const decimals = value.decimals;
        if (!isPlainObject(decimals) || decimals.kind !== 'numberValueNode' ||
          typeof decimals.number !== 'number' || !Number.isInteger(decimals.number) ||
          decimals.number < 0 || decimals.number > 18) {
          throw new PayloadValidationError('Custom IDL amount decimals must be a literal integer from 0 to 18.');
        }
      }
      if (value.kind === 'fixedCountNode' && (typeof value.value !== 'number' || value.value > 4096 || value.value < 0)) {
        throw new PayloadValidationError('Custom IDL fixed array count exceeds the supported bounds.');
      }
      if (typeof value.interpolatedIntent === 'string' && value.interpolatedIntent.length > 512) {
        throw new PayloadValidationError('Custom IDL summary templates can contain up to 512 characters.');
      }
      for (const item of Object.values(value)) visit(item, depth + 1);
    }
  }
  visit(raw, 0);
  return raw;
}

function validateCustomFixture(
  raw: unknown,
  fallbackFlow: FlowKind,
): AnalyzeRequestPayload['customFixture'] {
  if (!isPlainObject(raw)) {
    throw new PayloadValidationError('Field "customFixture" must be a JSON object.');
  }
  assertNoForbiddenPathKeys(raw, 'customFixture');

  const flow = raw.flow !== undefined ? validateFlow(raw.flow) : fallbackFlow;
  if (flow !== fallbackFlow) {
    throw new PayloadValidationError('Fixture flow must match the selected analysis flow.');
  }

  const out: NonNullable<AnalyzeRequestPayload['customFixture']> = {
    flow,
  };

  if (raw.id !== undefined) {
    if (typeof raw.id !== 'string' || raw.id.length > 80) {
      throw new PayloadValidationError('customFixture.id must be a string (max 80 chars).');
    }
    out.id = raw.id;
  }

  if (raw.title !== undefined) {
    if (typeof raw.title !== 'string' || raw.title.length > 160) {
      throw new PayloadValidationError('customFixture.title must be a string (max 160 chars).');
    }
    out.title = raw.title;
  }

  if (raw.input !== undefined) {
    out.input = validateInputMap(raw.input, flow, 'customFixture.input');
  }

  if (raw.expect !== undefined) {
    if (!isPlainObject(raw.expect)) {
      throw new PayloadValidationError('customFixture.expect must be an object.');
    }
    assertNoForbiddenPathKeys(raw.expect, 'customFixture.expect');
    out.expect = raw.expect;
  }

  if (raw.mutations !== undefined) {
    if (!isPlainObject(raw.mutations)) {
      throw new PayloadValidationError('customFixture.mutations must be an object.');
    }
    const cleanMutations: Record<string, string> = {};
    for (const [k, v] of Object.entries(raw.mutations)) {
      if (typeof v !== 'string') {
        throw new PayloadValidationError(`customFixture.mutations.${k} must be a string.`);
      }
      cleanMutations[k] = v;
    }
    out.mutations = cleanMutations;
  }

  return out;
}

export function validateAnalyzePayload(raw: Record<string, unknown>): AnalyzeRequestPayload {
  const allowedTopKeys = new Set([
    'flow',
    'presetId',
    'inputOverrides',
    'faults',
    'runMutations',
    'compareBaseline',
    'customIdl',
    'customFixture',
  ]);

  for (const key of Object.keys(raw)) {
    if (!allowedTopKeys.has(key)) {
      throw new PayloadValidationError(`Unsupported field "${key}" in /api/analyze payload.`);
    }
  }

  const flow =
    raw.flow !== undefined
      ? validateFlow(raw.flow)
      : isPlainObject(raw.customFixture) && raw.customFixture.flow !== undefined
        ? validateFlow(raw.customFixture.flow)
        : 'swap.exactIn';

  const payload: AnalyzeRequestPayload = {
    flow,
  };

  if (raw.presetId !== undefined) {
    payload.presetId = validatePresetId(raw.presetId);
  }
  if (raw.inputOverrides !== undefined) {
    payload.inputOverrides = validateInputMap(raw.inputOverrides, flow, 'inputOverrides');
  }
  if (raw.faults !== undefined) {
    payload.faults = validateFaults(raw.faults);
  }
  if (raw.runMutations !== undefined) {
    if (typeof raw.runMutations !== 'boolean') {
      throw new PayloadValidationError('Field "runMutations" must be a boolean.');
    }
    payload.runMutations = raw.runMutations;
  }
  if (raw.compareBaseline !== undefined) {
    if (typeof raw.compareBaseline !== 'boolean') {
      throw new PayloadValidationError('Field "compareBaseline" must be a boolean.');
    }
    payload.compareBaseline = raw.compareBaseline;
  }
  if (raw.customIdl !== undefined) {
    payload.customIdl = validateCustomIdl(raw.customIdl);
  }
  if (raw.customFixture !== undefined) {
    payload.customFixture = validateCustomFixture(raw.customFixture, flow);
  }

  return payload;
}

export function validateSrfc41Payload(raw: Record<string, unknown>): Srfc41RequestPayload {
  const allowedKeys = new Set([
    'malicious',
    'injectUnplannedRisk',
    'injectMalicious',
    'riskKind',
  ]);
  for (const key of Object.keys(raw)) {
    if (!allowedKeys.has(key)) {
      throw new PayloadValidationError(`Unsupported field "${key}" in /api/srfc41 payload.`);
    }
  }

  const rawFlag =
    raw.malicious ?? raw.injectUnplannedRisk ?? raw.injectMalicious ?? false;
  if (typeof rawFlag !== 'boolean') {
    throw new PayloadValidationError('Field "malicious" must be a boolean.');
  }

  let riskKind: 'approve' | 'transfer' | undefined;
  if (raw.riskKind !== undefined) {
    if (raw.riskKind !== 'approve' && raw.riskKind !== 'transfer') {
      throw new PayloadValidationError(
        'Field "riskKind" must be either "approve" or "transfer".',
      );
    }
    riskKind = raw.riskKind;
  }

  return {
    malicious: rawFlag,
    riskKind,
  };
}
