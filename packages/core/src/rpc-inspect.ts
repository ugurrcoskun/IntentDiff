import {
  AccountRole,
  decompileTransactionMessage,
  getCompiledTransactionMessageDecoder,
  getTransactionDecoder,
  type AccountMeta,
  type Address,
  type Instruction,
  type InstructionWithAccounts,
  type InstructionWithData,
  type ReadonlyUint8Array,
} from '@solana/kit';
import { STAKE_PROGRAM_ADDRESS, WITHDRAW_DISCRIMINATOR } from '@solana-program/stake';
import { createFromJson, type RootNode } from 'codama';
import {
  CLOCK_SYSVAR_ADDRESS,
  STAKE_HISTORY_SYSVAR_ADDRESS,
  formatHexPreview,
} from './builders/stake-withdraw.js';
import { accountRoleToString, isSignerRole } from './message.js';
import { renderInstructionPreview } from './preview.js';
import { ScenarioValidationError, loadIdlFromFile } from './scenario.js';
import type {
  FlowKind,
  LiveChainInspectionReport,
  LiveTxInstructionReport,
  SolanaCluster,
} from './types.js';

export type CodamaIdlObject = Record<string, unknown>;

const BASE58_SIGNATURE_REGEX = /^[1-9A-HJ-NP-Za-km-z]{64,96}$/;

const CLUSTER_RPC: Record<SolanaCluster, string> = {
  devnet: 'https://api.devnet.solana.com',
  'mainnet-beta': 'https://api.mainnet-beta.solana.com',
};

const KNOWN_PROGRAMS: Record<string, string> = {
  '11111111111111111111111111111111': 'System Program',
  Stake11111111111111111111111111111111111111: 'Solana Stake Program',
  ComputeBudget111111111111111111111111111111: 'Compute Budget',
  TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA: 'SPL Token Program',
  TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb: 'SPL Token-2022',
  ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL: 'Associated Token Account',
  MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr: 'SPL Memo v2',
  Memo1UhkJRfHyvLMcVucJwxXeuD728EqVDDwQDxFMNo: 'SPL Memo v1',
  Vote111111111111111111111111111111111111111: 'Vote Program',
  Ed25519SigVerify111111111111111111111111111: 'Ed25519 SigVerify',
  BPFLoaderUpgradeab1e11111111111111111111111: 'BPF Upgradeable Loader',
};

export interface InspectWireTxOptions {
  signature: string;
  cluster: SolanaCluster;
  rpcEndpoint?: string;
  slot?: number | null;
  blockTime?: number | null;
  txFailed?: boolean;
  loadedAddresses?: { writable?: string[]; readonly?: string[] };
  customIdl?: CodamaIdlObject;
  baseDir?: string;
}

function isLegacyStakeWithdrawAccounts(accounts: readonly AccountMeta[]): boolean {
  if (accounts.length < 3) return false;
  if (
    accounts.some(
      (a) =>
        a.address === CLOCK_SYSVAR_ADDRESS ||
        a.address === STAKE_HISTORY_SYSVAR_ADDRESS,
    )
  ) {
    return true;
  }
  const index2 = accounts[2];
  return accounts.length >= 5 && Boolean(index2 && !isSignerRole(index2.role));
}

function isStakeWithdrawDiscriminator(data: ReadonlyUint8Array): boolean {
  if (data.length < 4) return false;
  const dv = new DataView(data.buffer, data.byteOffset, data.byteLength);
  return dv.getUint32(0, true) === WITHDRAW_DISCRIMINATOR;
}

function bytesToHex(bytes: ReadonlyUint8Array): string {
  return Buffer.from(bytes).toString('hex');
}

function resolveProgramLabel(
  programAddress: string,
  swapProgramAddress: string,
  customIdl?: CodamaIdlObject,
): string {
  if (programAddress === swapProgramAddress) {
    return 'IntentDiff Swap Program';
  }
  const customProgram = customIdl?.program as
    | { publicKey?: string; name?: string }
    | undefined;
  if (customProgram?.publicKey && customProgram.publicKey === programAddress) {
    return customProgram.name
      ? `Custom IDL (${customProgram.name})`
      : 'Custom IDL Program';
  }
  return KNOWN_PROGRAMS[programAddress] ?? 'External Program';
}

function extractWireTransactionMessage(wireBytes: Uint8Array): Uint8Array {
  try {
    const decodedTx = getTransactionDecoder().decode(wireBytes);
    return new Uint8Array(decodedTx.messageBytes);
  } catch {
    // Fallback: caller may have supplied raw unsigned compiled message bytes directly
    return wireBytes;
  }
}

/**
 * Decodes real wire-format Solana transaction bytes (legacy or v0),
 * evaluates every instruction against official Stake IDL, IntentDiff Swap IDL,
 * and optional custom Codama IDL, and reports Clear Signing coverage + blind-signing warnings.
 */
export async function inspectWireTransactionBytes(
  wireBytes: Uint8Array,
  options: InspectWireTxOptions,
): Promise<LiveChainInspectionReport> {
  const cluster = options.cluster;
  const rpcEndpoint = options.rpcEndpoint ?? CLUSTER_RPC[cluster];
  const explorerUrl =
    cluster === 'mainnet-beta'
      ? `https://explorer.solana.com/tx/${options.signature}`
      : `https://explorer.solana.com/tx/${options.signature}?cluster=devnet`;

  const messageBytes = extractWireTransactionMessage(wireBytes);
  const rawMessageBase64 = Buffer.from(messageBytes).toString('base64');
  const rawMessageHexPreview = formatHexPreview(messageBytes);

  let compiled: ReturnType<
    ReturnType<typeof getCompiledTransactionMessageDecoder>['decode']
  >;
  try {
    compiled = getCompiledTransactionMessageDecoder().decode(messageBytes);
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    throw new ScenarioValidationError(
      `Failed to decode Solana transaction bytes: ${detail}`,
      'INVALID_WIRE_TRANSACTION',
    );
  }

  if (compiled.version !== 'legacy' && compiled.version !== 0) {
    throw new ScenarioValidationError(
      `Unsupported Solana transaction message version: ${String(compiled.version)}`,
      'UNSUPPORTED_MESSAGE_VERSION',
    );
  }

  const messageVersion: 'legacy' | 'v0' =
    compiled.version === 0 ? 'v0' : 'legacy';
  const lookups =
    compiled.version === 0 && Array.isArray(compiled.addressTableLookups)
      ? compiled.addressTableLookups
      : [];
  const addressTableLookupCount = lookups.length;

  const staticAccounts = compiled.staticAccounts.map((a) => String(a));
  const signerCount = compiled.header.numSignerAccounts;
  const signers = staticAccounts.slice(0, signerCount);
  const feePayer = staticAccounts[0] ?? null;

  const stakeIdl = loadIdlFromFile('fixtures/stake.idl.json', options.baseDir);
  const swapIdl = loadIdlFromFile('fixtures/swap.idl.json', options.baseDir);
  const swapProgramAddress = String(
    (swapIdl.program as { publicKey?: string } | undefined)?.publicKey ?? '',
  );
  const customProgramAddress = String(
    (options.customIdl?.program as { publicKey?: string } | undefined)?.publicKey ??
      '',
  );

  const instructionReports: LiveTxInstructionReport[] = [];

  if (compiled.version === 0 && addressTableLookupCount > 0) {
    // Resolve accounts via RPC meta.loadedAddresses if provided, while transparently flagging ALT dependence
    const loadedWritable = options.loadedAddresses?.writable ?? [];
    const loadedReadonly = options.loadedAddresses?.readonly ?? [];
    const combinedAccounts = [
      ...staticAccounts,
      ...loadedWritable,
      ...loadedReadonly,
    ];

    for (let i = 0; i < compiled.instructions.length; i++) {
      const ci = compiled.instructions[i]!;
      const programAddress =
        combinedAccounts[ci.programAddressIndex] ?? `ALT_INDEX_${ci.programAddressIndex}`;
      const accountIndices = ci.accountIndices ?? [];
      const data = ci.data ?? new Uint8Array();
      const accounts = accountIndices.map((acctIdx: number, pos: number) => ({
        index: pos,
        address: combinedAccounts[acctIdx] ?? `UNRESOLVED_ALT[${acctIdx}]`,
        role:
          acctIdx < signerCount
            ? 'SIGNER'
            : acctIdx < staticAccounts.length
              ? 'STATIC'
              : 'ALT_LOADED',
      }));

      instructionReports.push({
        index: i,
        programAddress,
        programLabel: resolveProgramLabel(
          programAddress,
          swapProgramAddress,
          options.customIdl,
        ),
        accountCount: accounts.length,
        accounts,
        dataHex: bytesToHex(data),
        dataLength: data.length,
        clearSigningStatus: 'UNRESOLVED_ALT',
        preview: null,
        errorCode: 'UNSUPPORTED_V0_WITH_ALT',
        warning: `v0 message references ${addressTableLookupCount} Address Lookup Table(s). Offline Clear Signing requires verified ALT proofs; otherwise signers face blind-signing risk.`,
      });
    }
  } else {
    const decompiled = decompileTransactionMessage(compiled);
    const instructions = decompiled.instructions as readonly (Instruction &
      Partial<InstructionWithAccounts<readonly AccountMeta[]>> &
      Partial<InstructionWithData<ReadonlyUint8Array>>)[];

    for (let i = 0; i < instructions.length; i++) {
      const ix = instructions[i]!;
      const programAddress = String(ix.programAddress);
      const programLabel = resolveProgramLabel(
        programAddress,
        swapProgramAddress,
        options.customIdl,
      );
      const rawAccounts = ix.accounts ?? [];
      const rawData = ix.data ?? new Uint8Array();
      const formattedAccounts = rawAccounts.map((acc, idx) => ({
        index: idx,
        address: String(acc.address),
        role: accountRoleToString(acc.role),
      }));

      const concreteIx = {
        programAddress: ix.programAddress as Address,
        accounts: rawAccounts.map((a) => ({
          address: a.address,
          role: a.role as AccountRole,
        })),
        data: new Uint8Array(rawData),
      };

      // Guard real-world Legacy Stake Withdraw Clock Sysvar layout
      if (
        programAddress === STAKE_PROGRAM_ADDRESS &&
        isStakeWithdrawDiscriminator(rawData) &&
        isLegacyStakeWithdrawAccounts(rawAccounts)
      ) {
        instructionReports.push({
          index: i,
          programAddress,
          programLabel,
          accountCount: formattedAccounts.length,
          accounts: formattedAccounts,
          dataHex: bytesToHex(rawData),
          dataLength: rawData.length,
          clearSigningStatus: 'GUARDED_LAYOUT',
          preview: null,
          errorCode: 'UNSUPPORTED_STAKE_WITHDRAW_LAYOUT',
          warning:
            'Legacy Stake Withdraw layout detected (Clock/StakeHistory sysvars shift withdrawAuthority). Blocked to prevent Codama from mislabeling Clock sysvar as Withdraw Authority.',
        });
        continue;
      }

      // Select matching Codama IDL if supported
      let matchedIdl: CodamaIdlObject | null = null;
      let matchedFlow: FlowKind = 'swap.exactIn';
      if (options.customIdl && customProgramAddress === programAddress) {
        matchedIdl = options.customIdl;
        matchedFlow =
          programAddress === STAKE_PROGRAM_ADDRESS
            ? 'stake.withdraw'
            : 'swap.exactIn';
      } else if (programAddress === STAKE_PROGRAM_ADDRESS) {
        matchedIdl = stakeIdl as unknown as CodamaIdlObject;
        matchedFlow = 'stake.withdraw';
      } else if (programAddress === swapProgramAddress) {
        matchedIdl = swapIdl as unknown as CodamaIdlObject;
        matchedFlow = 'swap.exactIn';
      }

      if (matchedIdl) {
        const rootNode: RootNode = createFromJson(JSON.stringify(matchedIdl)).getRoot();
        const rendered = await renderInstructionPreview(
          rootNode,
          concreteIx,
          matchedFlow,
        );
        if (rendered.ok && rendered.preview) {
          instructionReports.push({
            index: i,
            programAddress,
            programLabel,
            accountCount: formattedAccounts.length,
            accounts: formattedAccounts,
            dataHex: bytesToHex(rawData),
            dataLength: rawData.length,
            clearSigningStatus: 'VERIFIED_PREVIEW',
            preview: rendered.preview,
          });
          continue;
        }
        instructionReports.push({
          index: i,
          programAddress,
          programLabel,
          accountCount: formattedAccounts.length,
          accounts: formattedAccounts,
          dataHex: bytesToHex(rawData),
          dataLength: rawData.length,
          clearSigningStatus: 'NO_IDL_AVAILABLE',
          preview: null,
          errorCode: rendered.errorCode ?? 'CODAMA_RENDER_FAILED',
          warning:
            rendered.errorMessage ??
            'Instruction did not produce a Codama sRFC 39 Clear Signing preview.',
        });
        continue;
      }

      const isScaffolding =
        programAddress === 'ComputeBudget111111111111111111111111111111' ||
        programAddress === 'MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr';

      instructionReports.push({
        index: i,
        programAddress,
        programLabel,
        accountCount: formattedAccounts.length,
        accounts: formattedAccounts,
        dataHex: bytesToHex(rawData),
        dataLength: rawData.length,
        clearSigningStatus: 'NO_IDL_AVAILABLE',
        preview: null,
        warning: isScaffolding
          ? 'Auxiliary/scaffolding instruction without sRFC 39 display metadata.'
          : 'No Codama sRFC 39 IDL registered for this program — signers must rely on blind signing or wallet-specific decoders.',
      });
    }
  }

  const clearSignedCount = instructionReports.filter(
    (ix) => ix.clearSigningStatus === 'VERIFIED_PREVIEW',
  ).length;
  const guardedCount = instructionReports.filter(
    (ix) =>
      ix.clearSigningStatus === 'GUARDED_LAYOUT' ||
      ix.clearSigningStatus === 'UNRESOLVED_ALT',
  ).length;
  const blindSigningCount = instructionReports.filter(
    (ix) => ix.clearSigningStatus === 'NO_IDL_AVAILABLE',
  ).length;

  let overallVerdict: LiveChainInspectionReport['overallVerdict'];
  let summaryLine: string;

  if (guardedCount > 0) {
    overallVerdict = 'GUARDED_WARNING';
    summaryLine = `GUARDED WARNING: ${guardedCount} instruction(s) flagged for unsafe legacy layout or unresolved v0 Address Lookup Tables (${clearSignedCount}/${instructionReports.length} Clear Signed).`;
  } else if (
    instructionReports.length > 0 &&
    clearSignedCount === instructionReports.length
  ) {
    overallVerdict = 'CLEAR_SIGNED';
    summaryLine = `CLEAR SIGNED: All ${clearSignedCount} instruction(s) rendered via @codama/dynamic-instructions@1.0.0 with zero blind-signing gaps.`;
  } else if (clearSignedCount > 0) {
    overallVerdict = 'PARTIAL_BLIND_SIGNING';
    summaryLine = `PARTIAL CLEAR SIGNING: ${clearSignedCount}/${instructionReports.length} instruction(s) verified via Codama; ${blindSigningCount} instruction(s) lack sRFC 39 metadata.`;
  } else {
    overallVerdict = 'UNVERIFIABLE';
    summaryLine = `BLIND SIGNING EXPOSURE: 0/${instructionReports.length} instruction(s) matched a registered sRFC 39 Codama IDL.`;
  }

  return {
    signature: options.signature,
    cluster,
    rpcEndpoint,
    explorerUrl,
    slot: options.slot ?? null,
    blockTime: options.blockTime ?? null,
    txStatus: options.txFailed ? 'FAILED_ON_CHAIN' : 'CONFIRMED',
    messageVersion,
    addressTableLookupCount,
    feePayer,
    signerCount,
    signers,
    instructionCount: instructionReports.length,
    clearSignedCount,
    blindSigningCount,
    guardedCount,
    rawMessageBase64,
    rawMessageHexPreview,
    instructions: instructionReports,
    overallVerdict,
    summaryLine,
  };
}

interface RpcTransactionResponse {
  result?: {
    slot?: number;
    blockTime?: number | null;
    transaction?: [string, string];
    meta?: {
      err?: unknown;
      loadedAddresses?: {
        writable?: string[];
        readonly?: string[];
      };
    } | null;
  } | null;
  error?: { code?: number; message?: string };
}

/**
 * Fetches a real transaction by signature from Solana Devnet or Mainnet JSON-RPC
 * and inspects its Clear Signing coverage via @solana/kit + Codama.
 */
export async function inspectLiveTransaction(
  signature: string,
  cluster: SolanaCluster = 'devnet',
  options: {
    rpcEndpoint?: string;
    customIdl?: CodamaIdlObject;
    baseDir?: string;
    timeoutMs?: number;
  } = {},
): Promise<LiveChainInspectionReport> {
  const trimmed = signature.trim();
  if (!BASE58_SIGNATURE_REGEX.test(trimmed)) {
    throw new ScenarioValidationError(
      'Invalid Solana transaction signature format (expected 64–96 Base58 characters).',
      'INVALID_SIGNATURE',
    );
  }

  const rpcEndpoint = options.rpcEndpoint ?? CLUSTER_RPC[cluster];
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 12_000);

  let payload: RpcTransactionResponse;
  try {
    const response = await fetch(rpcEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'getTransaction',
        params: [
          trimmed,
          {
            encoding: 'base64',
            commitment: 'confirmed',
            maxSupportedTransactionVersion: 0,
          },
        ],
      }),
    });

    if (!response.ok) {
      throw new ScenarioValidationError(
        `Solana RPC returned HTTP ${response.status} from ${rpcEndpoint}.`,
        'RPC_HTTP_ERROR',
      );
    }

    payload = (await response.json()) as RpcTransactionResponse;
  } catch (err) {
    if (err instanceof ScenarioValidationError) throw err;
    const msg =
      err instanceof Error && err.name === 'AbortError'
        ? `Solana RPC request timed out after ${options.timeoutMs ?? 12_000}ms.`
        : `Failed to reach Solana RPC (${rpcEndpoint}): ${err instanceof Error ? err.message : String(err)}`;
    throw new ScenarioValidationError(msg, 'RPC_NETWORK_ERROR');
  } finally {
    clearTimeout(timer);
  }

  if (payload.error) {
    throw new ScenarioValidationError(
      `Solana RPC error: ${payload.error.message ?? JSON.stringify(payload.error)}`,
      'RPC_METHOD_ERROR',
    );
  }

  if (!payload.result || !payload.result.transaction?.[0]) {
    throw new ScenarioValidationError(
      `Transaction "${trimmed}" was not found on Solana ${cluster}. Check the cluster selection or signature.`,
      'TX_NOT_FOUND',
    );
  }

  const wireBytes = new Uint8Array(
    Buffer.from(payload.result.transaction[0], 'base64'),
  );

  return inspectWireTransactionBytes(wireBytes, {
    signature: trimmed,
    cluster,
    rpcEndpoint,
    slot: payload.result.slot ?? null,
    blockTime: payload.result.blockTime ?? null,
    txFailed: payload.result.meta?.err != null,
    loadedAddresses: payload.result.meta?.loadedAddresses,
    customIdl: options.customIdl,
    baseDir: options.baseDir,
  });
}
