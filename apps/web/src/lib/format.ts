import type { CheckStatus, MutationStatus } from './types';

export function truncateAddress(value: string, head = 6, tail = 5): string {
  if (value.length <= head + tail + 3) return value;
  return `${value.slice(0, head)}…${value.slice(-tail)}`;
}

export function getStatusPalette(status: CheckStatus | MutationStatus | 'SAFE_COLLAPSE' | 'RISK_DETECTED') {
  switch (status) {
    case 'PASS':
    case 'VISIBLE_CHANGE':
    case 'SAFE_COLLAPSE':
      return {
        text: 'text-[#22C55E]',
        bg: 'bg-[#22C55E]/[0.09]',
        border: 'border-[#22C55E]/40',
        dot: 'bg-[#22C55E]',
        hex: '#22C55E',
      };
    case 'FAIL':
    case 'BLIND_SPOT':
    case 'RISK_DETECTED':
      return {
        text: 'text-[#EF4444]',
        bg: 'bg-[#EF4444]/[0.09]',
        border: 'border-[#EF4444]/45',
        dot: 'bg-[#EF4444]',
        hex: '#EF4444',
      };
    case 'UNVERIFIABLE':
    default:
      return {
        text: 'text-[#F59E0B]',
        bg: 'bg-[#F59E0B]/[0.09]',
        border: 'border-[#F59E0B]/45',
        dot: 'bg-[#F59E0B]',
        hex: '#F59E0B',
      };
  }
}

export interface HexByteToken {
  byte: string;
  changed: boolean;
  index: number;
}

/**
 * Decodes a standard base64 string into uppercase hex (works in both browser and Node).
 */
export function base64ToHex(base64: string): string {
  if (!base64) return '';
  try {
    const binary = atob(base64);
    let hex = '';
    for (let i = 0; i < binary.length; i++) {
      hex += binary.charCodeAt(i).toString(16).padStart(2, '0').toUpperCase();
    }
    return hex;
  } catch {
    return '';
  }
}

/**
 * Splits a hex string into 2-char byte tokens and flags byte indices
 * that differ from the comparison hex string.
 */
export function diffHexBytes(primaryHex: string, referenceHex?: string): HexByteToken[] {
  const cleanPrimary = primaryHex.replace(/^0x/i, '').replace(/\s+/g, '');
  const cleanRef = referenceHex ? referenceHex.replace(/^0x/i, '').replace(/\s+/g, '') : '';
  const tokens: HexByteToken[] = [];

  for (let i = 0; i < cleanPrimary.length; i += 2) {
    const byte = cleanPrimary.slice(i, i + 2).toUpperCase();
    const refByte = cleanRef ? cleanRef.slice(i, i + 2).toUpperCase() : byte;
    tokens.push({
      byte,
      changed: Boolean(referenceHex) && byte !== refByte,
      index: i / 2,
    });
  }
  return tokens;
}

/**
 * Provides clear editorial root-cause diagnosis separating the 3 layers.
 */
export function getLayerDiagnosis(
  messageStatus: CheckStatus,
  previewStatus: CheckStatus,
  blindSpotCount: number,
): { headline: string; detail: string; tone: CheckStatus } {
  if (messageStatus === 'UNVERIFIABLE') {
    return {
      headline: 'UNVERIFIABLE MESSAGE LAYOUT',
      detail:
        'The compiled Solana message layout failed safety guards (e.g., legacy Clock sysvar account ordering or unsupported ALT). Refusing silent mislabeling.',
      tone: 'UNVERIFIABLE',
    };
  }
  if (blindSpotCount > 0) {
    return {
      headline: 'BLIND SPOT IN CLEAR SIGNING',
      detail: 'A critical message field changed while the corresponding preview stayed the same.',
      tone: 'FAIL',
    };
  }
  if (messageStatus === 'FAIL' && previewStatus === 'PASS') {
    return {
      headline: 'WALLET IS HONEST · PRODUCT BUILT WRONG TX',
      detail:
        'Message layer diverged from user intent, while Clear Signing accurately reflected the wrong message bytes. Fix the dApp transaction builder.',
      tone: 'FAIL',
    };
  }
  if (messageStatus === 'PASS' && previewStatus === 'FAIL') {
    return {
      headline: 'MESSAGE IS VALID · IDL DISPLAY DRIFT',
      detail:
        'Compiled Solana message matches user intent, but Codama display metadata rendered misleading values (e.g., decimal scaling or omitted field).',
      tone: 'FAIL',
    };
  }
  if (messageStatus === 'FAIL' && previewStatus === 'FAIL') {
    return {
      headline: 'COMPOUND MESSAGE & PREVIEW MISMATCH',
      detail:
        'Both the unsigned Solana message and Clear Signing display diverged from expected user intent.',
      tone: 'FAIL',
    };
  }
  if (previewStatus === 'UNVERIFIABLE') {
    return {
      headline: 'PREVIEW LAYER UNVERIFIABLE',
      detail:
        'Codama dynamic instruction renderer could not derive a deterministic preview for this instruction.',
      tone: 'UNVERIFIABLE',
    };
  }
  return {
    headline: 'INTENT · MESSAGE · PREVIEW ALIGNED',
    detail:
      'Unsigned Solana message matches expected atomic parameters and Clear Signing preview faithfully surfaces every critical field.',
    tone: 'PASS',
  };
}
