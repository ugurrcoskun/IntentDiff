import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  AccountRole,
  address,
  appendTransactionMessageInstruction,
  compileTransaction,
  createKeyPairSignerFromBytes,
  createSolanaRpc,
  createTransactionMessage,
  getAddressEncoder,
  getBase64EncodedWireTransaction,
  getProgramDerivedAddress,
  getSignatureFromTransaction,
  pipe,
  setTransactionMessageFeePayerSigner,
  setTransactionMessageLifetimeUsingBlockhash,
  signTransactionMessageWithSigners,
} from '@solana/kit';

const root = fileURLToPath(new URL('../', import.meta.url));
const manifestPath = join(root, 'artifacts/devnet-deployment.json');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as Record<string, unknown>;
const programId = address(String(manifest.programId));
const rpcUrl = 'https://api.devnet.solana.com';
const rpc = createSolanaRpc(rpcUrl);

const SYSTEM_PROGRAM = address('11111111111111111111111111111111');
const USDC_MINT = address('EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v');
const WSOL_MINT = address('So11111111111111111111111111111111111111112');
const SOURCE_ATA = address('5TBaAd6S3R88W4w6CBZjH9BktcYR8AekMdYbVYbQ4rsX');
const DEST_ATA = address('wtCv4CUpM4hmXixYno9Xxwq9yspfeZ2cEBdtXwgT2u7');
const RECIPIENT = address('DbTxNudxvQENY5RCsXSMLjG9xnUkMqHNV3fkhmazoJYf');

function anchorDisc(name: string): Uint8Array {
  return new Uint8Array(createHash('sha256').update(`global:${name}`).digest().subarray(0, 8));
}

async function waitConfirmed(sig: string): Promise<void> {
  for (let i = 0; i < 40; i++) {
    const res = await rpc.getSignatureStatuses([sig as never]).send();
    const st = res.value[0];
    if (st?.err) throw new Error(`Transaction ${sig} failed: ${JSON.stringify(st.err)}`);
    if (st?.confirmationStatus === 'confirmed' || st?.confirmationStatus === 'finalized') {
      return;
    }
    await new Promise((r) => setTimeout(r, 800));
  }
  throw new Error(`Timed out confirming ${sig}`);
}

async function main() {
  const keyBytes = new Uint8Array(
    JSON.parse(readFileSync(join(homedir(), '.config/solana/id.json'), 'utf8')) as number[],
  );
  const signer = await createKeyPairSignerFromBytes(keyBytes);
  const addrEncoder = getAddressEncoder();

  const [poolPda] = await getProgramDerivedAddress({
    programAddress: programId,
    seeds: [
      Buffer.from('pool'),
      addrEncoder.encode(USDC_MINT),
      addrEncoder.encode(WSOL_MINT),
    ],
  });

  console.log('Program:', programId);
  console.log('Signer: ', signer.address);
  console.log('PoolPDA:', poolPda);

  // 1. Initialize pool if not yet initialized (rate 25/4 -> 100 USDC yields 0.625 SOL >= 0.62 SOL)
  const existingPool = await rpc.getAccountInfo(poolPda, { encoding: 'base64' }).send();
  if (!existingPool.value) {
    const initData = new Uint8Array(24);
    initData.set(anchorDisc('initialize_pool'), 0);
    const dv = new DataView(initData.buffer);
    dv.setBigUint64(8, 25n, true);
    dv.setBigUint64(16, 4n, true);

    const { value: latestBlockhash } = await rpc.getLatestBlockhash().send();
    const initMsg = pipe(
      createTransactionMessage({ version: 'legacy' }),
      (tx) => setTransactionMessageFeePayerSigner(signer, tx),
      (tx) => setTransactionMessageLifetimeUsingBlockhash(latestBlockhash, tx),
      (tx) =>
        appendTransactionMessageInstruction(
          {
            programAddress: programId,
            accounts: [
              { address: signer.address, role: AccountRole.WRITABLE_SIGNER },
              { address: USDC_MINT, role: AccountRole.READONLY },
              { address: WSOL_MINT, role: AccountRole.READONLY },
              { address: poolPda, role: AccountRole.WRITABLE },
              { address: SYSTEM_PROGRAM, role: AccountRole.READONLY },
            ],
            data: initData,
          },
          tx,
        ),
    );
    const signedInit = await signTransactionMessageWithSigners(initMsg);
    const initSig = getSignatureFromTransaction(signedInit);
    await rpc
      .sendTransaction(getBase64EncodedWireTransaction(signedInit), {
        encoding: 'base64',
        preflightCommitment: 'confirmed',
      })
      .send();
    await waitConfirmed(initSig);
    console.log('INITIALIZE_POOL_SIG:', initSig);
  }

  // 2. Execute real on-chain swap_exact_in(100 USDC -> min 0.62 SOL)
  const swapData = new Uint8Array(24);
  swapData.set(anchorDisc('swap_exact_in'), 0);
  const dv2 = new DataView(swapData.buffer);
  dv2.setBigUint64(8, 100_000_000n, true); // 100 USDC (6 dec)
  dv2.setBigUint64(16, 620_000_000n, true); // 0.62 SOL (9 dec)

  const { value: latestBlockhash2 } = await rpc.getLatestBlockhash().send();
  const swapMsg = pipe(
    createTransactionMessage({ version: 'legacy' }),
    (tx) => setTransactionMessageFeePayerSigner(signer, tx),
    (tx) => setTransactionMessageLifetimeUsingBlockhash(latestBlockhash2, tx),
    (tx) =>
      appendTransactionMessageInstruction(
        {
          programAddress: programId,
          accounts: [
            { address: signer.address, role: AccountRole.READONLY_SIGNER },
            { address: SOURCE_ATA, role: AccountRole.WRITABLE },
            { address: DEST_ATA, role: AccountRole.WRITABLE },
            { address: RECIPIENT, role: AccountRole.WRITABLE },
            { address: poolPda, role: AccountRole.WRITABLE },
          ],
          data: swapData,
        },
        tx,
      ),
  );
  // Sanity compile check
  compileTransaction(swapMsg);
  const signedSwap = await signTransactionMessageWithSigners(swapMsg);
  const swapSig = getSignatureFromTransaction(signedSwap);
  await rpc
    .sendTransaction(getBase64EncodedWireTransaction(signedSwap), {
      encoding: 'base64',
      preflightCommitment: 'confirmed',
    })
    .send();
  await waitConfirmed(swapSig);
  console.log('SAMPLE_SWAP_SIG:', swapSig);
  console.log('SAMPLE_SWAP_EXPLORER:', `https://explorer.solana.com/tx/${swapSig}?cluster=devnet`);

  manifest.sampleSwapSignature = swapSig;
  manifest.sampleSwapExplorerUrl = `https://explorer.solana.com/tx/${swapSig}?cluster=devnet`;
  manifest.poolPda = poolPda;
  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
