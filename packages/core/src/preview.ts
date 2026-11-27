import { getInstructionDisplay } from '@codama/dynamic-instructions';
import type { RootNode } from 'codama';
import type { ConcreteInstruction } from './message.js';
import {
  formatAtomicToDecimal,
  parseDecimalToAtomic,
} from './scenario.js';
import type {
  FieldComparison,
  FlowKind,
  PreviewField,
  PreviewSummary,
} from './types.js';

export interface ParsedAmountDisplay {
  atomic: bigint;
  unit: string;
  numericText: string;
  canonical: string;
}

export interface StructuredPreviewRoles {
  /** Exact field values extracted from Codama display.fields keyed by canonical role name. */
  fieldValues: Record<string, string | null>;
  /** Exact placeholder values extracted from display.interpolatedIntent using the IDL template. */
  interpolatedValues: Record<string, string | null>;
  /** All signer values explicitly displayed in structured fields (exact address strings). */
  displayedSigners: string[];
  /** Label mapping derived from the IDL instruction definition. */
  roleLabels: Record<string, string>;
}

export interface PreviewRenderResult {
  ok: boolean;
  preview: PreviewSummary | null;
  roles: StructuredPreviewRoles | null;
  errorCode?: string;
  errorMessage?: string;
}

interface RawIdlNode {
  [key: string]: unknown;
}

const AMOUNT_DISPLAY_RE = /^(\d+(?:\.\d+)?)\s+([A-Za-z0-9._-]+)$/;

function humanizeCamelCase(name: string): string {
  const spaced = name
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .trim();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

function getIdlInstructionNode(
  idl: RootNode,
  flow: FlowKind,
): RawIdlNode | null {
  const root = idl as unknown as RawIdlNode;
  const program = root.program as RawIdlNode | undefined;
  const instructions = program?.instructions as RawIdlNode[] | undefined;
  if (!Array.isArray(instructions)) {
    return null;
  }
  const targetName = flow === 'swap.exactIn' ? 'swapExactIn' : 'withdraw';
  return instructions.find((ix) => ix.name === targetName) ?? null;
}

function deriveRoleLabelMap(
  idl: RootNode,
  flow: FlowKind,
): {
  roleLabels: Record<string, string>;
  signerLabels: Set<string>;
  template: string | null;
} {
  const ixNode = getIdlInstructionNode(idl, flow);
  const roleLabels: Record<string, string> = Object.create(null);
  const signerLabels = new Set<string>();

  if (ixNode) {
    const args = (ixNode.arguments as RawIdlNode[] | undefined) ?? [];
    for (const arg of args) {
      if (typeof arg.name !== 'string') continue;
      const display = arg.display as RawIdlNode | undefined;
      const label =
        typeof display?.label === 'string' && display.label.trim().length > 0
          ? display.label.trim()
          : humanizeCamelCase(arg.name);
      const canonicalRole =
        flow === 'stake.withdraw' && arg.name === 'args' ? 'amount' : arg.name;
      roleLabels[canonicalRole] = label;
    }

    const accounts = (ixNode.accounts as RawIdlNode[] | undefined) ?? [];
    for (const acc of accounts) {
      if (typeof acc.name !== 'string') continue;
      const display = acc.display as RawIdlNode | undefined;
      const label =
        typeof display?.label === 'string' && display.label.trim().length > 0
          ? display.label.trim()
          : humanizeCamelCase(acc.name);
      roleLabels[acc.name] = label;
      if (acc.isSigner === true) {
        signerLabels.add(label.toLowerCase());
      }
    }
  }

  // Ensure canonical defaults exist even if a custom IDL omits explicit labels
  if (flow === 'swap.exactIn') {
    roleLabels.amountIn ??= 'Amount In';
    roleLabels.minAmountOut ??= 'Minimum Output';
    roleLabels.recipient ??= 'Recipient';
    roleLabels.user ??= 'Signer';
    signerLabels.add(roleLabels.user.toLowerCase());
  } else {
    roleLabels.amount ??= 'Amount';
    roleLabels.recipient ??= 'Recipient';
    roleLabels.stake ??= 'Stake Account';
    roleLabels.withdrawAuthority ??= 'Withdraw Authority';
    roleLabels.lockupAuthority ??= 'Lockup Authority';
    signerLabels.add(roleLabels.withdrawAuthority.toLowerCase());
    signerLabels.add(roleLabels.lockupAuthority.toLowerCase());
  }

  const ixDisplay = ixNode?.display as RawIdlNode | undefined;
  const template =
    typeof ixDisplay?.interpolatedIntent === 'string'
      ? ixDisplay.interpolatedIntent
      : null;

  return { roleLabels, signerLabels, template };
}

/**
 * Parses an interpolatedIntent string against its IDL template using a strict anchored
 * token pattern (e.g., `${data.minAmountOut}` -> role `minAmountOut`), avoiding any
 * naive substring matching.
 */
function parseInterpolatedTemplateValues(
  template: string | null,
  interpolatedIntent: string | null,
  flow: FlowKind,
): Record<string, string | null> {
  if (!template || !interpolatedIntent) return {};

  const placeholders = [...template.matchAll(/\$\{\s*(data|accounts)\.([a-zA-Z0-9_]+)\s*\}/g)];
  if (placeholders.length === 0) return {};

  const prefix = template.slice(0, placeholders[0]!.index);
  if (!interpolatedIntent.startsWith(prefix)) return {};
  const result: Record<string, string | null> = Object.create(null);
  let cursor = prefix.length;
  for (const [index, placeholder] of placeholders.entries()) {
    const next = placeholders[index + 1];
    const delimiter = template.slice(placeholder.index + placeholder[0].length, next?.index);
    if (next && !delimiter) return {};
    const end = next
      ? interpolatedIntent.indexOf(delimiter, cursor)
      : interpolatedIntent.endsWith(delimiter) ? interpolatedIntent.length - delimiter.length : -1;
    if (end <= cursor) return {};
    const value = interpolatedIntent.slice(cursor, end).trim();
    const role = flow === 'stake.withdraw' && placeholder[1] === 'data' && placeholder[2] === 'args'
      ? 'amount'
      : placeholder[2]!;
    if (role in result && result[role] !== value) return {};
    result[role] = value;
    cursor = end + delimiter.length;
  }
  return result;
}

/**
 * Strictly parses a formatted Codama amount display string such as "0.62 SOL" or "100 USDC"
 * into atomic BigInt units and unit symbol without floating point math.
 */
export function parseFormattedAmount(
  text: string,
  expectedDecimals: number,
): ParsedAmountDisplay | null {
  const trimmed = text.trim();
  const match = AMOUNT_DISPLAY_RE.exec(trimmed);
  if (!match) {
    return null;
  }
  const numericText = match[1]!;
  const unit = match[2]!;
  try {
    const atomic = parseDecimalToAtomic(numericText, expectedDecimals, 'preview.amount', {
      allowZero: true,
    });
    return {
      atomic,
      unit,
      numericText,
      canonical: formatAtomicToDecimal(atomic, expectedDecimals, unit),
    };
  } catch {
    return null;
  }
}

/**
 * Extracts structured per-role values from a Codama PreviewSummary using the IDL's
 * declared role labels and interpolatedIntent template (zero substring checks).
 */
export function extractStructuredPreviewRoles(
  preview: PreviewSummary,
  idl: RootNode,
  flow: FlowKind,
): StructuredPreviewRoles {
  const { roleLabels, signerLabels, template } = deriveRoleLabelMap(idl, flow);

  const byNormalizedLabel = new Map<string, PreviewField | null>();
  for (const field of preview.fields) {
    const label = field.label.trim().toLowerCase();
    byNormalizedLabel.set(label, byNormalizedLabel.has(label) ? null : field);
  }

  const labelUseCount = new Map<string, number>();
  for (const label of Object.values(roleLabels)) {
    const normalized = label.trim().toLowerCase();
    labelUseCount.set(normalized, (labelUseCount.get(normalized) ?? 0) + 1);
  }
  const fieldValues: Record<string, string | null> = Object.create(null);
  for (const [role, expectedLabel] of Object.entries(roleLabels)) {
    const normalized = expectedLabel.trim().toLowerCase();
    const found = labelUseCount.get(normalized) === 1 ? byNormalizedLabel.get(normalized) : null;
    fieldValues[role] = found ? found.value.trim() : null;
  }

  const interpolatedValues = parseInterpolatedTemplateValues(
    template,
    preview.interpolatedIntent,
    flow,
  );

  const displayedSigners: string[] = [];
  for (const field of preview.fields) {
    if (signerLabels.has(field.label.trim().toLowerCase())) {
      displayedSigners.push(field.value.trim());
    }
  }

  return {
    fieldValues,
    interpolatedValues,
    displayedSigners,
    roleLabels,
  };
}

/**
 * Renders a concrete Solana instruction through the real @codama/dynamic-instructions@1.0.0
 * `getInstructionDisplay` engine and extracts structured per-role display values.
 */
export async function renderInstructionPreview(
  idl: RootNode,
  instruction: ConcreteInstruction,
  flow: FlowKind,
): Promise<PreviewRenderResult> {
  try {
    const display = await getInstructionDisplay(idl, instruction);
    if (!display) {
      return {
        ok: false,
        preview: null,
        roles: null,
        errorCode: 'PREVIEW_NOT_RECOGNIZED',
        errorMessage:
          'Codama getInstructionDisplay returned null: instruction could not be matched or decoded against the provided IDL.',
      };
    }

    const fields: PreviewField[] = display.fields.map((f) => ({
      label: f.label,
      value: f.value,
    }));

    const renderedLines: string[] = [];
    if (display.intent) {
      renderedLines.push(`Intent: ${display.intent}`);
    }
    if (display.interpolatedIntent) {
      renderedLines.push(`Summary: ${display.interpolatedIntent}`);
    }
    for (const f of fields) {
      renderedLines.push(`${f.label}: ${f.value}`);
    }

    const preview: PreviewSummary = {
      engine: '@codama/dynamic-instructions@1.0.0',
      intent: display.intent ?? null,
      interpolatedIntent: display.interpolatedIntent ?? null,
      fields,
      renderedText: renderedLines.join('\n'),
    };

    const roles = extractStructuredPreviewRoles(preview, idl, flow);
    return {
      ok: true,
      preview,
      roles,
    };
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      preview: null,
      roles: null,
      errorCode: 'PREVIEW_ENGINE_ERROR',
      errorMessage: `Codama getInstructionDisplay threw an error: ${detail}`,
    };
  }
}

/**
 * Structured per-role comparison for numeric token/SOL amount fields in preview.
 */
export function comparePreviewAmountRole(params: {
  role: string;
  label: string;
  expectedAtomic: bigint;
  expectedDecimals: number;
  expectedUnit: string;
  roles: StructuredPreviewRoles;
}): FieldComparison {
  const { role, label, expectedAtomic, expectedDecimals, expectedUnit, roles } =
    params;
  const expectedDisplay = formatAtomicToDecimal(
    expectedAtomic,
    expectedDecimals,
    expectedUnit,
  );
  const expectedLabelText = `${expectedDisplay} (${expectedAtomic.toString()} atomic)`;

  const fieldValue = roles.fieldValues[role] ?? null;
  const interpolatedValue = roles.interpolatedValues[role] ?? null;

  if (fieldValue === null) {
    return {
      field: role,
      label,
      expected: expectedLabelText,
      actual: interpolatedValue,
      status: 'FAIL',
      reason:
        interpolatedValue === null
          ? `Role "${role}" is completely missing from both Codama preview fields and interpolated intent.`
          : `Role "${role}" is omitted from structured Codama preview fields (possible skip:"always" blind spot).`,
    };
  }

  const parsedField = parseFormattedAmount(fieldValue, expectedDecimals);
  if (!parsedField) {
    return {
      field: role,
      label,
      expected: expectedLabelText,
      actual: fieldValue,
      status: 'FAIL',
      reason: `Preview field "${fieldValue}" could not be parsed as a valid ${expectedUnit} amount at ${expectedDecimals} decimals.`,
    };
  }

  if (parsedField.unit !== expectedUnit) {
    return {
      field: role,
      label,
      expected: expectedLabelText,
      actual: fieldValue,
      status: 'FAIL',
      reason: `Preview unit mismatch: expected "${expectedUnit}", displayed "${parsedField.unit}".`,
    };
  }

  if (parsedField.atomic !== expectedAtomic) {
    return {
      field: role,
      label,
      expected: expectedLabelText,
      actual: `${fieldValue} (${parsedField.atomic.toString()} atomic at ${expectedDecimals} dec)`,
      status: 'FAIL',
      reason: `Preview amount mismatch: message encodes ${expectedDisplay}, but Codama preview displays ${fieldValue} (likely IDL decimals/format drift).`,
    };
  }

  // If the interpolated intent template also includes this role, verify it structurally too
  if (interpolatedValue !== null) {
    const parsedInterp = parseFormattedAmount(
      interpolatedValue,
      expectedDecimals,
    );
    if (
      !parsedInterp ||
      parsedInterp.unit !== expectedUnit ||
      parsedInterp.atomic !== expectedAtomic
    ) {
      return {
        field: role,
        label,
        expected: expectedLabelText,
        actual: `${fieldValue} (interpolated: ${interpolatedValue})`,
        status: 'FAIL',
        reason: `Interpolated intent value "${interpolatedValue}" disagrees with structured field "${fieldValue}".`,
      };
    }
  }

  return {
    field: role,
    label,
    expected: expectedLabelText,
    actual: fieldValue,
    status: 'PASS',
  };
}

/**
 * Structured per-role comparison for Solana address fields in preview (exact equality).
 */
export function comparePreviewAddressRole(params: {
  role: string;
  label: string;
  expectedAddress: string;
  roles: StructuredPreviewRoles;
}): FieldComparison {
  const { role, label, expectedAddress, roles } = params;
  const fieldValue = roles.fieldValues[role] ?? null;
  const interpolatedValue = roles.interpolatedValues[role] ?? null;

  if (fieldValue === null) {
    return {
      field: role,
      label,
      expected: expectedAddress,
      actual: interpolatedValue,
      status: 'FAIL',
      reason:
        interpolatedValue === null
          ? `Address role "${role}" is completely missing from Codama preview fields and interpolated intent.`
          : `Address role "${role}" is omitted from structured Codama preview fields.`,
    };
  }

  if (fieldValue !== expectedAddress) {
    return {
      field: role,
      label,
      expected: expectedAddress,
      actual: fieldValue,
      status: 'FAIL',
      reason: `Preview address mismatch for "${role}": message encodes ${expectedAddress}, but preview displays ${fieldValue}.`,
    };
  }

  if (interpolatedValue !== null && interpolatedValue !== expectedAddress) {
    return {
      field: role,
      label,
      expected: expectedAddress,
      actual: `${fieldValue} (interpolated: ${interpolatedValue})`,
      status: 'FAIL',
      reason: `Interpolated intent address "${interpolatedValue}" disagrees with message address "${expectedAddress}".`,
    };
  }

  return {
    field: role,
    label,
    expected: expectedAddress,
    actual: fieldValue,
    status: 'PASS',
  };
}

/**
 * Checks structurally whether a given signer address is explicitly surfaced in the Codama preview fields.
 */
export function isAddressSurfacedInPreviewFields(
  preview: PreviewSummary,
  targetAddress: string,
): string | null {
  for (const field of preview.fields) {
    if (field.value.trim() === targetAddress) {
      return `${field.label}: ${field.value.trim()}`;
    }
  }
  return null;
}
