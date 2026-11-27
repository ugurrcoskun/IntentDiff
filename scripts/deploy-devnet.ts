import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const workspace = fileURLToPath(new URL('../programs/intentdiff-swap/', import.meta.url));
const root = fileURLToPath(new URL('../', import.meta.url));
const programKey = 'target/deploy/intentdiff_swap-keypair.json';
const programBinary = 'target/deploy/intentdiff_swap.so';
const base58 = '[1-9A-HJ-NP-Za-km-z]';

const home = homedir();
const enrichedEnv = {
  ...process.env,
  PATH: [
    join(home, '.cargo', 'bin'),
    join(home, '.local', 'share', 'solana', 'install', 'active_release', 'bin'),
    process.env.PATH ?? '',
  ].join(':'),
};

function run(command: string, args: string[], capture = false): string {
  return execFileSync(command, args, {
    cwd: workspace,
    env: enrichedEnv,
    encoding: 'utf8',
    stdio: ['inherit', capture ? 'pipe' : 'inherit', 'inherit'],
  }) ?? '';
}

function hasCommand(command: string): boolean {
  try {
    execFileSync(command, ['--version'], {
      cwd: workspace,
      env: enrichedEnv,
      stdio: 'ignore',
    });
    return true;
  } catch {
    return false;
  }
}

function readDocument<T>(relativePath: string): T {
  return JSON.parse(readFileSync(join(root, relativePath), 'utf8')) as T;
}

function writeDocument(relativePath: string, document: object): void {
  writeFileSync(join(root, relativePath), `${JSON.stringify(document, null, 2)}\n`);
}

function syncDeclareId(programId: string): void {
  const libPath = join(workspace, 'programs', 'intentdiff-swap', 'src', 'lib.rs');
  const anchorTomlPath = join(workspace, 'Anchor.toml');
  const libSrc = readFileSync(libPath, 'utf8').replace(
    /declare_id!\("[^"]+"\);/,
    `declare_id!("${programId}");`,
  );
  writeFileSync(libPath, libSrc);

  const tomlSrc = readFileSync(anchorTomlPath, 'utf8').replace(
    /intentdiff_swap\s*=\s*"[^"]+"/g,
    `intentdiff_swap = "${programId}"`,
  );
  writeFileSync(anchorTomlPath, tomlSrc);
}

function deploy(): void {
  run('solana', ['--version']);

  if (!existsSync(join(workspace, programKey))) {
    run('solana-keygen', ['new', '--no-bip39-passphrase', '-o', programKey, '--silent']);
  }

  const keyAddress = run('solana-keygen', ['pubkey', programKey], true).trim();
  if (!new RegExp(`^${base58}{32,44}$`).test(keyAddress)) {
    throw new Error('Solana CLI returned an invalid program public key.');
  }

  syncDeclareId(keyAddress);

  if (hasCommand('anchor')) {
    run('anchor', ['build']);
  } else {
    run('cargo-build-sbf', [
      '--manifest-path',
      'programs/intentdiff-swap/Cargo.toml',
      '--sbf-out-dir',
      'target/deploy',
    ]);
  }

  const output = run('solana', [
    'program', 'deploy', programBinary, '--program-id', programKey, '--url', 'devnet',
  ], true);
  process.stdout.write(output);
  const programId = output.match(new RegExp(`^Program Id:\\s*(${base58}{32,44})\\s*$`, 'm'))?.[1];
  const deploySignature = output.match(new RegExp(`^Signature:\\s*(${base58}{64,88})\\s*$`, 'm'))?.[1];
  if (programId !== keyAddress || !deploySignature) {
    throw new Error('Deployment output did not confirm the expected program address and transaction signature.');
  }
  run('solana', ['program', 'show', programId, '--url', 'devnet']);

  const idlPath = 'fixtures/swap.idl.json';
  const fixturePath = 'fixtures/swap-usdc-sol.json';
  const manifestPath = 'artifacts/devnet-deployment.json';
  const idl = readDocument<{ program: { publicKey: string } }>(idlPath);
  const fixture = readDocument<{ input: { programAddress: string }; expect: { program: string } }>(fixturePath);
  const manifest = readDocument<Record<string, unknown>>(manifestPath);

  idl.program.publicKey = programId;
  fixture.input.programAddress = programId;
  fixture.expect.program = programId;
  writeDocument(idlPath, idl);
  writeDocument(fixturePath, fixture);
  writeDocument(manifestPath, {
    ...manifest,
    programId,
    status: 'deployed',
    deployed: true,
    deploySignature,
    sampleSwapSignature: null,
    explorerUrl: `https://explorer.solana.com/address/${programId}?cluster=devnet`,
    honestyDisclosure: {
      isLiveOnChain: true,
      quoteOnly: true,
      claimStatus: 'Devnet deployment verified with solana program show.',
    },
  });
}

const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--deploy') {
  try {
    deploy();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
} else {
  console.log('Usage: npx --no-install tsx scripts/deploy-devnet.ts --deploy');
  console.log('Builds the Anchor quote demo (via anchor or cargo-build-sbf) and deploys to Devnet.');
  if (args.length && args[0] !== '--help') process.exitCode = 2;
}
