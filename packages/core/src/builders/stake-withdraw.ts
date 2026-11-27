import {
  AccountRole,
  address,
  appendTransactionMessageInstruction,
  compileTransactionMessage,
  createNoopSigner,
  createTransactionMessage,
  getCompiledTransactionMessageEncoder,
  pipe,
  setTransactionMessageFeePayer,
  setTransactionMessageLifetimeUsingBlockhash,
  type AccountMeta,
  type Instruction,
  type InstructionWithAccounts,
  type InstructionWithData,
  type ReadonlyUint8Array,
} from '@solana/kit';
import {
  STAKE_PROGRAM_ADDRESS,
  getWithdrawInstruction,
  getWithdrawInstructionDataEncoder,
} from '@solana-program/stake';
import {
  parseDecimalToAtomic,
  validateAddress,
  validateBlockhash,
} from '../scenario.js';
import type {
  CompiledMessageArtifact,
  FaultInjection,
  MessageVersion,
  StakeWithdrawInput,
} from '../types.js';

export const CLOCK_SYSVAR_ADDRESS = address(
  'SysvarC1ock11111111111111111111111111111111',
);
export const STAKE_HISTORY_SYSVAR_ADDRESS = address(
  'SysvarStakeHistory1111111111111111111111111',
);

export type StakeWithdrawBuiltInstruction = Instruction<typeof STAKE_PROGRAM_ADDRESS> &
  InstructionWithAccounts<readonly AccountMeta[]> &
  InstructionWithData<ReadonlyUint8Array>;

export interface BuildStakeWithdrawOptions {
  faults?: FaultInjection;
  version?: MessageVersion;
}

/**
 * Builds a real Solana Stake Program Withdraw instruction using the official
 * @solana-program/stake SDK, with optional fault injections for testing
 * builder bugs, legacy Clock sysvar layout, or extra signers.
 */
export function buildStakeWithdrawInstruction(
  input: StakeWithdrawInput,
  faults?: FaultInjection,
): StakeWithdrawBuiltInstruction {
  const effectiveAmountSol = faults?.builderWrongAmountSol ?? input.amountSol;
  const lamports = parseDecimalToAtomic(
    effectiveAmountSol,
    9,
    'stake.withdraw.amountSol',
  );

  const stakeAddr = validateAddress(input.stake, 'stake.withdraw.stake');
  const recipientAddr = validateAddress(
    input.recipient,
    'stake.withdraw.recipient',
  );
  const withdrawAuthorityAddr = validateAddress(
    input.withdrawAuthority,
    'stake.withdraw.withdrawAuthority',
  );
  const lockupAuthorityAddr = input.lockupAuthority
    ? validateAddress(input.lockupAuthority, 'stake.withdraw.lockupAuthority')
    : undefined;

  let baseAccounts: AccountMeta[];
  let data: ReadonlyUint8Array;

  if (faults?.injectLegacyStakeClockLayout) {
    // Historical Solana Stake Withdraw layout (pre-sysvar-removal):
    // [0] stake (writable), [1] recipient (writable), [2] Clock sysvar (readonly),
    // [3] StakeHistory sysvar (readonly), [4] withdrawAuthority (readonly signer),
    // optional [5] lockupAuthority (readonly signer).
    data = getWithdrawInstructionDataEncoder().encode({ args: lamports });
    baseAccounts = [
      { address: stakeAddr, role: AccountRole.WRITABLE },
      { address: recipientAddr, role: AccountRole.WRITABLE },
      { address: CLOCK_SYSVAR_ADDRESS, role: AccountRole.READONLY },
      { address: STAKE_HISTORY_SYSVAR_ADDRESS, role: AccountRole.READONLY },
      { address: withdrawAuthorityAddr, role: AccountRole.READONLY_SIGNER },
    ];
    if (lockupAuthorityAddr) {
      baseAccounts.push({
        address: lockupAuthorityAddr,
        role: AccountRole.READONLY_SIGNER,
      });
    }
  } else {
    const officialIx = getWithdrawInstruction({
      stake: stakeAddr,
      recipient: recipientAddr,
      withdrawAuthority: createNoopSigner(withdrawAuthorityAddr),
      ...(lockupAuthorityAddr
        ? { lockupAuthority: createNoopSigner(lockupAuthorityAddr) }
        : {}),
      args: lamports,
    });
    baseAccounts = officialIx.accounts.map((acc) => ({
      address: acc.address,
      role: acc.role,
    }));
    data = officialIx.data;
  }

  if (faults?.injectExtraSigner) {
    const extraSignerAddr = validateAddress(
      faults.injectExtraSigner,
      'faults.injectExtraSigner',
    );
    baseAccounts.push({
      address: extraSignerAddr,
      role: AccountRole.READONLY_SIGNER,
    });
  }

  return {
    programAddress: STAKE_PROGRAM_ADDRESS,
    accounts: baseAccounts,
    data,
  };
}

export function formatHexPreview(bytes: Uint8Array, maxBytes = 48): string {
  const slice = bytes.subarray(0, Math.min(bytes.length, maxBytes));
  const hex = Array.from(slice, (b) => b.toString(16).padStart(2, '0')).join(' ');
  return bytes.length > maxBytes ? `${hex} ... (${bytes.length} bytes)` : hex;
}

/**
 * Compiles a real unsigned Solana transaction message (legacy or v0) containing
 * the Stake Withdraw instruction using @solana/kit.
 */
export function buildStakeWithdrawMessage(
  input: StakeWithdrawInput,
  options: BuildStakeWithdrawOptions = {},
): CompiledMessageArtifact {
  const version: MessageVersion = options.version ?? 'legacy';
  const feePayerAddr = validateAddress(
    input.feePayer,
    'stake.withdraw.feePayer',
  );
  const recentBlockhash = validateBlockhash(
    input.blockhash,
    'stake.withdraw.blockhash',
  );
  const ix = buildStakeWithdrawInstruction(input, options.faults);

  const compiled =
    version === 'v0'
      ? compileTransactionMessage(
          pipe(
            createTransactionMessage({ version: 0 }),
            (m) => setTransactionMessageFeePayer(feePayerAddr, m),
            (m) =>
              setTransactionMessageLifetimeUsingBlockhash(
                { blockhash: recentBlockhash, lastValidBlockHeight: 0n },
                m,
              ),
            (m) => appendTransactionMessageInstruction(ix, m),
          ),
        )
      : compileTransactionMessage(
          pipe(
            createTransactionMessage({ version: 'legacy' }),
            (m) => setTransactionMessageFeePayer(feePayerAddr, m),
            (m) =>
              setTransactionMessageLifetimeUsingBlockhash(
                { blockhash: recentBlockhash, lastValidBlockHeight: 0n },
                m,
              ),
            (m) => appendTransactionMessageInstruction(ix, m),
          ),
        );

  const encoded = getCompiledTransactionMessageEncoder().encode(compiled);
  const messageBytes = new Uint8Array(encoded);
  return {
    version,
    messageBytes,
    base64: Buffer.from(messageBytes).toString('base64'),
    hexPreview: formatHexPreview(messageBytes),
  };
}
