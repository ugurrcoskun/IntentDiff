import type { CheckStatus, MutationStatus } from './types';

export function truncateAddress(value: string, head = 6, tail = 5): string {
  if (value.length <= head + tail + 3) return value;
  return `${value.slice(0, head)}…${value.slice(-tail)}`;
}

export function getStatusPalette(
  status: CheckStatus | MutationStatus | 'SAFE_COLLAPSE' | 'RISK_DETECTED',
) {
  switch (status) {
    case 'PASS':
    case 'VISIBLE_CHANGE':
    case 'SAFE_COLLAPSE':
      return {
        text: 'text-[#30D158]',
        bg: 'bg-[#30D158]/[0.11]',
        border: 'border-[#30D158]/35',
        dot: 'bg-[#30D158]',
        hex: '#30D158',
      };
    case 'FAIL':
    case 'BLIND_SPOT':
    case 'RISK_DETECTED':
      return {
        text: 'text-[#FF453A]',
        bg: 'bg-[#FF453A]/[0.11]',
        border: 'border-[#FF453A]/45',
        dot: 'bg-[#FF453A]',
        hex: '#FF453A',
      };
    case 'UNVERIFIABLE':
    default:
      return {
        text: 'text-[#FF9F0A]',
        bg: 'bg-[#FF9F0A]/[0.11]',
        border: 'border-[#FF9F0A]/40',
        dot: 'bg-[#FF9F0A]',
        hex: '#FF9F0A',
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
  locale: 'en' | 'tr' = 'en',
): { headline: string; detail: string; tone: CheckStatus } {
  const isTr = locale === 'tr';

  if (messageStatus === 'UNVERIFIABLE') {
    return {
      headline: isTr
        ? 'Doğrulanamayan mesaj yerleşimi engellendi'
        : 'Unverifiable message layout guarded',
      detail: isTr
        ? 'Derlenen Solana mesajı güvenlik kurallarına takıldı (eski Clock sysvar hesap sıralaması veya çözümlenmemiş ALT gibi). Yanlış etiketleme engellendi.'
        : 'The compiled Solana message layout triggered safety guards (such as legacy Clock sysvar account ordering or an unresolved ALT). Refusing silent mislabeling.',
      tone: 'UNVERIFIABLE',
    };
  }
  if (blindSpotCount > 0) {
    return {
      headline: isTr
        ? 'Clear Signing ekranında kör nokta tespit edildi'
        : 'Blind spot detected in Clear Signing',
      detail: isTr
        ? 'İmzalanan kritik bir mesaj alanı değiştiği halde donanım cüzdanı önizlemesi tamamen aynı kaldı.'
        : 'A critical signed message field changed while the hardware preview stayed identical.',
      tone: 'FAIL',
    };
  }
  if (messageStatus === 'FAIL' && previewStatus === 'PASS') {
    return {
      headline: isTr
        ? 'Cüzdan dürüst — işlem oluşturucu (builder) kaymış'
        : 'Wallet is honest — transaction builder drifted',
      detail: isTr
        ? 'İmzasız mesaj kullanıcı niyetinden saptı; Clear Signing ekranı ise yanlış byte’ları doğru şekilde gösterdi. dApp işlem oluşturucusunu düzeltin.'
        : 'The unsigned message diverged from user intent, while Clear Signing accurately displayed the wrong bytes. Fix the dApp transaction builder.',
      tone: 'FAIL',
    };
  }
  if (messageStatus === 'PASS' && previewStatus === 'FAIL') {
    return {
      headline: isTr
        ? 'Mesaj geçerli — IDL cüzdan gösterimi hatalı'
        : 'Message valid — IDL display drifted',
      detail: isTr
        ? 'Derlenen Solana mesajı kullanıcı niyetiyle eşleşiyor ancak Codama gösterim metaverisi yanıltıcı değerler üretti (yanlış ondalık veya gizlenen alan gibi).'
        : 'The compiled Solana message matches user intent, but Codama display metadata rendered misleading values (such as wrong decimals or an omitted field).',
      tone: 'FAIL',
    };
  }
  if (messageStatus === 'FAIL' && previewStatus === 'FAIL') {
    return {
      headline: isTr
        ? 'Hem mesaj hem cüzdan önizlemesi uyuşmuyor'
        : 'Message and preview both diverged',
      detail: isTr
        ? 'Hem imzasız Solana mesajı hem de Clear Signing ekranı beklenen kullanıcı niyetiyle uyuşmadı.'
        : 'Both the unsigned Solana message and Clear Signing display disagreed with expected user intent.',
      tone: 'FAIL',
    };
  }
  if (previewStatus === 'UNVERIFIABLE') {
    return {
      headline: isTr ? 'Önizleme katmanı doğrulanamadı' : 'Preview layer unverifiable',
      detail: isTr
        ? 'Codama dinamik komut motoru bu işlem için deterministik bir Clear Signing ekranı üretemedi.'
        : 'Codama dynamic instruction renderer could not derive a deterministic Clear Signing preview.',
      tone: 'UNVERIFIABLE',
    };
  }
  return {
    headline: isTr
      ? 'Niyet, mesaj ve cüzdan ekranı birebir uyumlu'
      : 'Intent, message, and preview aligned',
    detail: isTr
      ? 'İmzasız Solana mesajı beklenen atomik değerlerle eşleşiyor ve Clear Signing ekranı tüm kritik alanları eksiksiz gösteriyor.'
      : 'Unsigned Solana message matches expected atomic parameters and the Clear Signing screen faithfully surfaces every critical field.',
    tone: 'PASS',
  };
}
