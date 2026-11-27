import { createHash } from 'node:crypto';
import {
  AccountRole,
  appendTransactionMessageInstruction,
  compileTransactionMessage,
  createTransactionMessage,
  getCompiledTransactionMessageEncoder,
  pipe,
  setTransactionMessageFeePayer,
  setTransactionMessageLifetimeUsingBlockhash,
  type AccountMeta,
  type Address,
  type Instruction,
  type InstructionWithAccounts,
  type InstructionWithData,
  type ReadonlyUint8Array,
} from '@solana/kit';
import {
  parseDecimalToAtomic,
  validateAddress,
  validateBlockhash,
} from '../scenario.js';
import type {
  CompiledMessageArtifact,
  FaultInjection,
  MessageVersion,
  SwapExactInInput,
} from '../types.js';
import { formatHexPreview } from './stake-withdraw.js';

/**
 * Anchor 8-byte instruction discriminator: sha256("global:swap_exact_in")[0..8]
 * Matches fixtures/swap.idl.json ("68688356a1bdb4d8").
 */
export const SWAP_EXACT_IN_DISCRIMINATOR: ReadonlyUint8Array = new Uint8Array(
  createHash('sha256').update('global:swap_exact_in').digest().subarray(0, 8),
);

export const SWAP_EXACT_IN_DISCRIMINATOR_HEX = Buffer.from(
  SWAP_EXACT_IN_DISCRIMINATOR,
).toString('hex');

export type SwapExactInBuiltInstruction = Instruction<Address> &
  InstructionWithAccounts<readonly AccountMeta[]> &
  InstructionWithData<ReadonlyUint8Array>;

export interface ParsedSwapExactInInstruction {
  programAddress: Address;
  accounts: {
    user: AccountMeta;
    sourceTokenAccount: AccountMeta;
    destinationTokenAccount: AccountMeta;
    recipient: AccountMeta;
    pool: AccountMeta;
    extraAccounts: AccountMeta[];
  };
  data: {
    discriminatorHex: string;
    amountIn: bigint;
    minAmountOut: bigint;
  };
}

export interface BuildSwapExactInOptions {
  faults?: FaultInjection;
  version?: MessageVersion;
}

export function encodeSwapExactInData(
  amountInAtomic: bigint,
  minAmountOutLamports: bigint,
): Uint8Array {
  const bytes = new Uint8Array(24);
  bytes.set(SWAP_EXACT_IN_DISCRIMINATOR, 0);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  view.setBigUint64(8, amountInAtomic, true);
  view.setBigUint64(16, minAmountOutLamports, true);
  return bytes;
}

export function parseSwapExactInInstruction(
  instruction: Instruction &
    InstructionWithAccounts<readonly AccountMeta[]> &
    InstructionWithData<ReadonlyUint8Array>,
): ParsedSwapExactInInstruction {
  const data = instruction.data;
  if (data.length !== 24) {
    throw new Error(
      `Invalid swapExactIn instruction data length: expected 24 bytes, got ${data.length}`,
    );
  }

  for (let i = 0; i < 8; i++) {
    if (data[i] !== SWAP_EXACT_IN_DISCRIMINATOR[i]) {
      const actualHex = Buffer.from(data.subarray(0, 8)).toString('hex');
      throw new Error(
        `Invalid swapExactIn discriminator: expected ${SWAP_EXACT_IN_DISCRIMINATOR_HEX}, got ${actualHex}`,
      );
    }
  }

  const accounts = instruction.accounts;
  if (accounts.length < 5) {
    throw new Error(
      `Invalid swapExactIn account count: expected at least 5 accounts, got ${accounts.length}`,
    );
  }

  const user = accounts[0]!;
  const sourceTokenAccount = accounts[1]!;
  const destinationTokenAccount = accounts[2]!;
  const recipient = accounts[3]!;
  const pool = accounts[4]!;
  const extraAccounts = accounts.slice(5);

  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const amountIn = view.getBigUint64(8, true);
  const minAmountOut = view.getBigUint64(16, true);

  return {
    programAddress: instruction.programAddress,
    accounts: {
      user,
      sourceTokenAccount,
      destinationTokenAccount,
      recipient,
      pool,
      extraAccounts,
    },
    data: {
      discriminatorHex: SWAP_EXACT_IN_DISCRIMINATOR_HEX,
      amountIn,
      minAmountOut,
    },
  };
}

/**
 * Builds a real SwapExactIn Solana instruction matching fixtures/swap.idl.json.
 */
export function buildSwapExactInInstruction(
  input: SwapExactInInput,
  faults?: FaultInjection,
): SwapExactInBuiltInstruction {
  const programAddress = validateAddress(
    input.programAddress,
    'swap.exactIn.programAddress',
  );
  const amountInAtomic = parseDecimalToAtomic(
    input.amountInUsdc,
    6,
    'swap.exactIn.amountInUsdc',
  );
  const effectiveMinOutSol = faults?.builderWrongMinOutSol ?? input.minAmountOutSol;
  const minAmountOutLamports = parseDecimalToAtomic(
    effectiveMinOutSol,
    9,
    'swap.exactIn.minAmountOutSol',
  );

  const userAddr = validateAddress(input.user, 'swap.exactIn.user');
  const sourceAddr = validateAddress(
    input.sourceTokenAccount,
    'swap.exactIn.sourceTokenAccount',
  );
  const destAddr = validateAddress(
    input.destinationTokenAccount,
    'swap.exactIn.destinationTokenAccount',
  );
  const recipientAddr = validateAddress(
    input.recipient,
    'swap.exactIn.recipient',
  );
  const poolAddr = validateAddress(input.pool, 'swap.exactIn.pool');

  const accounts: AccountMeta[] = [
    { address: userAddr, role: AccountRole.READONLY_SIGNER },
    { address: sourceAddr, role: AccountRole.WRITABLE },
    { address: destAddr, role: AccountRole.WRITABLE },
    { address: recipientAddr, role: AccountRole.WRITABLE },
    { address: poolAddr, role: AccountRole.WRITABLE },
  ];

  if (faults?.injectExtraSigner) {
    const extraSignerAddr = validateAddress(
      faults.injectExtraSigner,
      'faults.injectExtraSigner',
    );
    accounts.push({
      address: extraSignerAddr,
      role: AccountRole.READONLY_SIGNER,
    });
  }

  return {
    programAddress,
    accounts,
    data: encodeSwapExactInData(amountInAtomic, minAmountOutLamports),
  };
}

/**
 * Compiles a real unsigned Solana transaction message (legacy or v0) containing
 * the SwapExactIn instruction using @solana/kit.
 */
export function buildSwapExactInMessage(
  input: SwapExactInInput,
  options: BuildSwapExactInOptions = {},
): CompiledMessageArtifact {
  const version: MessageVersion = options.version ?? 'legacy';
  const feePayerAddr = validateAddress(input.feePayer, 'swap.exactIn.feePayer');
  const recentBlockhash = validateBlockhash(
    input.blockhash,
    'swap.exactIn.blockhash',
  );
  const ix = buildSwapExactInInstruction(input, options.faults);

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
