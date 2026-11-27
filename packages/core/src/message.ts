import {
  AccountRole,
  decompileTransactionMessage,
  getCompiledTransactionMessageDecoder,
  type AccountMeta,
  type Instruction,
  type InstructionWithAccounts,
  type InstructionWithData,
  type ReadonlyUint8Array,
} from '@solana/kit';
import {
  STAKE_PROGRAM_ADDRESS,
  WITHDRAW_DISCRIMINATOR,
  getWithdrawInstructionDataDecoder,
  parseWithdrawInstruction,
} from '@solana-program/stake';
import {
  CLOCK_SYSVAR_ADDRESS,
  STAKE_HISTORY_SYSVAR_ADDRESS,
  formatHexPreview,
} from './builders/stake-withdraw.js';
import { parseSwapExactInInstruction } from './builders/swap-exact-in.js';
import { formatAtomicToDecimal } from './scenario.js';
import type {
  DecodedAccountInfo,
  DecodedMessageSummary,
  FlowKind,
  MessageVersion,
} from './types.js';

export type ConcreteInstruction = Instruction &
  InstructionWithAccounts<readonly AccountMeta[]> &
  InstructionWithData<ReadonlyUint8Array>;

export interface MessageDecodeResult {
  ok: boolean;
  status: 'PASS' | 'FAIL' | 'UNVERIFIABLE';
  decoded: DecodedMessageSummary | null;
  instruction: ConcreteInstruction | null;
  errorCode?: string;
  errorMessage?: string;
}

export function accountRoleToString(role: AccountRole): string {
  switch (role) {
    case AccountRole.READONLY:
      return 'READONLY';
    case AccountRole.WRITABLE:
      return 'WRITABLE';
    case AccountRole.READONLY_SIGNER:
      return 'READONLY_SIGNER';
    case AccountRole.WRITABLE_SIGNER:
      return 'WRITABLE_SIGNER';
    default:
      return `UNKNOWN(${String(role)})`;
  }
}

export function isSignerRole(role: AccountRole): boolean {
  return (
    role === AccountRole.READONLY_SIGNER ||
    role === AccountRole.WRITABLE_SIGNER
  );
}

export function isSignerRoleString(role: string): boolean {
  return role === 'READONLY_SIGNER' || role === 'WRITABLE_SIGNER';
}

function isLegacyStakeWithdrawLayout(accounts: readonly AccountMeta[]): boolean {
  if (accounts.length < 3) {
    return false;
  }
  const index2 = accounts[2];
  const index3 = accounts[3];

  if (index2 && index2.address === CLOCK_SYSVAR_ADDRESS) {
    return true;
  }
  if (index3 && index3.address === STAKE_HISTORY_SYSVAR_ADDRESS) {
    return true;
  }
  if (
    accounts.some(
      (acc) =>
        acc.address === CLOCK_SYSVAR_ADDRESS ||
        acc.address === STAKE_HISTORY_SYSVAR_ADDRESS,
    )
  ) {
    return true;
  }
  if (accounts.length >= 5 && index2 && !isSignerRole(index2.role)) {
    return true;
  }
  return false;
}

/**
 * Decodes an unsigned compiled Solana transaction message (legacy or v0) using @solana/kit,
 * rejects v0 messages with Address Lookup Tables (UNSUPPORTED_V0_WITH_ALT),
 * and guards against legacy Stake Withdraw Clock sysvar mislabeling (UNSUPPORTED_STAKE_WITHDRAW_LAYOUT).
 */
export function decodeTransactionMessage(
  messageInput: Uint8Array | string,
  flow: FlowKind,
): MessageDecodeResult {
  const messageBytes =
    typeof messageInput === 'string'
      ? new Uint8Array(Buffer.from(messageInput, 'base64'))
      : messageInput;

  const rawMessageBase64 = Buffer.from(messageBytes).toString('base64');
  const rawMessageHexPreview = formatHexPreview(messageBytes);

  let compiled: ReturnType<
    ReturnType<typeof getCompiledTransactionMessageDecoder>['decode']
  >;
  try {
    compiled = getCompiledTransactionMessageDecoder().decode(messageBytes);
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      status: 'UNVERIFIABLE',
      decoded: null,
      instruction: null,
      errorCode: 'INVALID_COMPILED_MESSAGE',
      errorMessage: `Failed to decode compiled Solana transaction message: ${detail}`,
    };
  }

  let version: MessageVersion;
  if (compiled.version === 'legacy') {
    version = 'legacy';
  } else if (compiled.version === 0) {
    version = 'v0';
    const lookups =
      'addressTableLookups' in compiled
        ? compiled.addressTableLookups
        : undefined;
    if (Array.isArray(lookups) && lookups.length > 0) {
      return {
        ok: false,
        status: 'UNVERIFIABLE',
        decoded: null,
        instruction: null,
        errorCode: 'UNSUPPORTED_V0_WITH_ALT',
        errorMessage: `v0 transaction message references ${lookups.length} Address Lookup Table(s) which cannot be resolved offline without chain state.`,
      };
    }
  } else {
    return {
      ok: false,
      status: 'UNVERIFIABLE',
      decoded: null,
      instruction: null,
      errorCode: 'UNSUPPORTED_MESSAGE_VERSION',
      errorMessage: `Unsupported Solana transaction message version: ${String(compiled.version)}`,
    };
  }

  let decompiled: ReturnType<typeof decompileTransactionMessage>;
  try {
    decompiled = decompileTransactionMessage(compiled);
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      status: 'UNVERIFIABLE',
      decoded: null,
      instruction: null,
      errorCode: 'DECOMPILE_MESSAGE_FAILED',
      errorMessage: `Failed to decompile Solana transaction message: ${detail}`,
    };
  }

  const instructions = decompiled.instructions;
  if (instructions.length === 0) {
    return {
      ok: false,
      status: 'FAIL',
      decoded: null,
      instruction: null,
      errorCode: 'EMPTY_TRANSACTION_MESSAGE',
      errorMessage: 'Transaction message contains zero instructions.',
    };
  }

  if (instructions.length > 1) {
    return {
      ok: false,
      status: 'UNVERIFIABLE',
      decoded: null,
      instruction: null,
      errorCode: 'MULTIPLE_INSTRUCTIONS_UNSUPPORTED',
      errorMessage: `Expected 1 instruction for single-flow verification, found ${instructions.length}. Use sRFC 41 flow analyzer for multi-instruction transactions.`,
    };
  }

  const rawIx = instructions[0]!;
  if (!rawIx.accounts || !rawIx.data) {
    return {
      ok: false,
      status: 'FAIL',
      decoded: null,
      instruction: null,
      errorCode: 'MALFORMED_INSTRUCTION',
      errorMessage: 'Decompiled instruction is missing accounts or data.',
    };
  }

  const ix: ConcreteInstruction = {
    programAddress: rawIx.programAddress,
    accounts: rawIx.accounts,
    data: rawIx.data,
  };

  if (flow === 'stake.withdraw') {
    // Guard BEFORE parseWithdrawInstruction so legacy Clock sysvar is never silently mislabeled as withdrawAuthority
    if (
      ix.programAddress === STAKE_PROGRAM_ADDRESS &&
      isLegacyStakeWithdrawLayout(ix.accounts)
    ) {
      let decodedArgs: Record<string, string> = {};
      try {
        const parsedData = getWithdrawInstructionDataDecoder().decode(ix.data);
        decodedArgs = {
          discriminator: String(parsedData.discriminator),
          amountLamports: parsedData.args.toString(),
          amountSol: formatAtomicToDecimal(parsedData.args, 9, 'SOL'),
        };
      } catch {
        decodedArgs = {
          rawDataHex: Buffer.from(ix.data).toString('hex'),
        };
      }

      const labeledAccounts: DecodedAccountInfo[] = ix.accounts.map(
        (acc, idx) => {
          let name: string;
          if (idx === 0) name = 'stake';
          else if (idx === 1) name = 'recipient';
          else if (acc.address === CLOCK_SYSVAR_ADDRESS)
            name = 'clockSysvar (legacy index 2)';
          else if (acc.address === STAKE_HISTORY_SYSVAR_ADDRESS)
            name = 'stakeHistorySysvar (legacy index 3)';
          else if (idx === 4 && isSignerRole(acc.role))
            name = 'withdrawAuthority (shifted index 4)';
          else if (isSignerRole(acc.role)) name = `extraSigner_${idx}`;
          else name = `account_${idx}`;
          return {
            name,
            address: acc.address,
            role: accountRoleToString(acc.role),
          };
        },
      );

      return {
        ok: false,
        status: 'UNVERIFIABLE',
        errorCode: 'UNSUPPORTED_STAKE_WITHDRAW_LAYOUT',
        errorMessage:
          'Legacy Solana Stake Withdraw layout detected (Clock sysvar at index 2 / StakeHistory at index 3 shifts withdrawAuthority to index 4). Modern Codama Stake IDL maps index 2 to withdrawAuthority and would silently mislabel Clock sysvar.',
        instruction: ix,
        decoded: {
          version,
          programAddress: ix.programAddress,
          instructionName: 'withdraw',
          accounts: labeledAccounts,
          args: decodedArgs,
          rawMessageBase64,
          rawMessageHexPreview,
          layoutWarning: 'UNSUPPORTED_STAKE_WITHDRAW_LAYOUT',
        },
      };
    }

    try {
      if (ix.data.length !== 12) throw new Error('Withdraw requires 12 data bytes.');
      const parsed = parseWithdrawInstruction(ix);
      if (parsed.data.discriminator !== WITHDRAW_DISCRIMINATOR) {
        throw new Error('Instruction discriminator does not match Withdraw.');
      }
      const accounts: DecodedAccountInfo[] = [
        {
          name: 'stake',
          address: parsed.accounts.stake.address,
          role: accountRoleToString(parsed.accounts.stake.role),
        },
        {
          name: 'recipient',
          address: parsed.accounts.recipient.address,
          role: accountRoleToString(parsed.accounts.recipient.role),
        },
        {
          name: 'withdrawAuthority',
          address: parsed.accounts.withdrawAuthority.address,
          role: accountRoleToString(parsed.accounts.withdrawAuthority.role),
        },
      ];

      if (parsed.accounts.lockupAuthority) {
        accounts.push({
          name: 'lockupAuthority',
          address: parsed.accounts.lockupAuthority.address,
          role: accountRoleToString(parsed.accounts.lockupAuthority.role),
        });
      }

      for (let i = 4; i < ix.accounts.length; i++) {
        const extra = ix.accounts[i]!;
        accounts.push({
          name: isSignerRole(extra.role) ? `extraSigner_${i}` : `extraAccount_${i}`,
          address: extra.address,
          role: accountRoleToString(extra.role),
        });
      }

      return {
        ok: true,
        status: 'PASS',
        instruction: ix,
        decoded: {
          version,
          programAddress: parsed.programAddress,
          instructionName: 'withdraw',
          accounts,
          args: {
            discriminator: String(parsed.data.discriminator),
            amountLamports: parsed.data.args.toString(),
            amountSol: formatAtomicToDecimal(parsed.data.args, 9, 'SOL'),
          },
          rawMessageBase64,
          rawMessageHexPreview,
        },
      };
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err);
      return {
        ok: false,
        status: 'FAIL',
        decoded: null,
        instruction: ix,
        errorCode: 'STAKE_INSTRUCTION_DECODE_FAILED',
        errorMessage: `Failed to parse Stake Withdraw instruction: ${detail}`,
      };
    }
  }

  // flow === 'swap.exactIn'
  try {
    const parsed = parseSwapExactInInstruction(ix);
    const accounts: DecodedAccountInfo[] = [
      {
        name: 'user',
        address: parsed.accounts.user.address,
        role: accountRoleToString(parsed.accounts.user.role),
      },
      {
        name: 'sourceTokenAccount',
        address: parsed.accounts.sourceTokenAccount.address,
        role: accountRoleToString(parsed.accounts.sourceTokenAccount.role),
      },
      {
        name: 'destinationTokenAccount',
        address: parsed.accounts.destinationTokenAccount.address,
        role: accountRoleToString(parsed.accounts.destinationTokenAccount.role),
      },
      {
        name: 'recipient',
        address: parsed.accounts.recipient.address,
        role: accountRoleToString(parsed.accounts.recipient.role),
      },
      {
        name: 'pool',
        address: parsed.accounts.pool.address,
        role: accountRoleToString(parsed.accounts.pool.role),
      },
    ];

    parsed.accounts.extraAccounts.forEach((extra, idx) => {
      const position = 5 + idx;
      accounts.push({
        name: isSignerRole(extra.role)
          ? `extraSigner_${position}`
          : `extraAccount_${position}`,
        address: extra.address,
        role: accountRoleToString(extra.role),
      });
    });

    return {
      ok: true,
      status: 'PASS',
      instruction: ix,
      decoded: {
        version,
        programAddress: parsed.programAddress,
        instructionName: 'swapExactIn',
        accounts,
        args: {
          discriminator: parsed.data.discriminatorHex,
          amountInAtomic: parsed.data.amountIn.toString(),
          amountInUsdc: formatAtomicToDecimal(parsed.data.amountIn, 6, 'USDC'),
          minAmountOutLamports: parsed.data.minAmountOut.toString(),
          minAmountOutSol: formatAtomicToDecimal(
            parsed.data.minAmountOut,
            9,
            'SOL',
          ),
        },
        rawMessageBase64,
        rawMessageHexPreview,
      },
    };
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      status: 'FAIL',
      decoded: null,
      instruction: ix,
      errorCode: 'SWAP_INSTRUCTION_DECODE_FAILED',
      errorMessage: `Failed to parse SwapExactIn instruction: ${detail}`,
    };
  }
}
