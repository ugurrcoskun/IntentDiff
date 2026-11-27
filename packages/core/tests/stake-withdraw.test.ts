import assert from 'node:assert/strict';
import test from 'node:test';
import {
  address,
  appendTransactionMessageInstruction,
  blockhash,
  compileTransactionMessage,
  createTransactionMessage,
  getCompiledTransactionMessageEncoder,
  pipe,
  setTransactionMessageFeePayer,
  setTransactionMessageLifetimeUsingBlockhash,
} from '@solana/kit';
import { STAKE_PROGRAM_ADDRESS } from '@solana-program/stake';
import {
  CLOCK_SYSVAR_ADDRESS,
  MAX_U64,
  ScenarioValidationError,
  buildStakeWithdrawInstruction,
  buildStakeWithdrawMessage,
  decodeTransactionMessage,
  formatAtomicToDecimal,
  loadIdlFromFile,
  loadScenarioFromFile,
  parseDecimalToAtomic,
  parseStrictU64String,
  renderInstructionPreview,
  validateAddress,
  verifyScenario,
} from '../src/index.js';

test('strict decimal and u64 BigInt parsing rejects floats, signs, overflow, and invalid addresses', () => {
  assert.equal(parseDecimalToAtomic('1.5', 9, 'amount'), 1_500_000_000n);
  assert.equal(parseDecimalToAtomic('0.000000001', 9, 'amount'), 1n);
  assert.equal(parseDecimalToAtomic('100', 6, 'usdc'), 100_000_000n);
  assert.equal(formatAtomicToDecimal(1_500_000_000n, 9, 'SOL'), '1.5 SOL');
  assert.equal(formatAtomicToDecimal(620_000_000n, 9, 'SOL'), '0.62 SOL');
  assert.equal(parseStrictU64String(MAX_U64.toString(), 'max'), MAX_U64);

  assert.throws(() => parseDecimalToAtomic('-1.5', 9, 'neg'), ScenarioValidationError);
  assert.throws(() => parseDecimalToAtomic('1e5', 9, 'sci'), ScenarioValidationError);
  assert.throws(() => parseDecimalToAtomic(' 1.5 ', 9, 'ws'), ScenarioValidationError);
  assert.throws(() => parseDecimalToAtomic('0', 9, 'zero'), ScenarioValidationError);
  assert.throws(() => parseDecimalToAtomic('0.0000000001', 9, 'prec'), ScenarioValidationError);
  assert.throws(
    () => parseStrictU64String((MAX_U64 + 1n).toString(), 'overflow'),
    ScenarioValidationError,
  );
  assert.throws(() => parseStrictU64String('12.34', 'nonint'), ScenarioValidationError);
  assert.throws(() => parseStrictU64String('1\n', 'ws'), ScenarioValidationError);
  assert.throws(() => validateAddress('not-a-valid-solana-address!!!', 'addr'), ScenarioValidationError);
  assert.throws(() => validateAddress(' 4ztXabmmKCjCFyZ3vxZUcGDdNfVgFZvHeVTd6GmjLehS', 'ws'), ScenarioValidationError);
});

test('non-withdraw discriminator fails message decoding', () => {
  const scenario = loadScenarioFromFile('fixtures/stake-withdraw.json');
  assert.equal(scenario.flow, 'stake.withdraw');
  const withdrawal = buildStakeWithdrawInstruction(scenario.input);
  const data = new Uint8Array(withdrawal.data);
  data[0] = 5;
  const message = pipe(
    createTransactionMessage({ version: 'legacy' }),
    (m) => setTransactionMessageFeePayer(address(scenario.input.feePayer), m),
    (m) => setTransactionMessageLifetimeUsingBlockhash({ blockhash: blockhash(scenario.input.blockhash), lastValidBlockHeight: 0n }, m),
    (m) => appendTransactionMessageInstruction({ ...withdrawal, data }, m),
  );
  const bytes = getCompiledTransactionMessageEncoder().encode(compileTransactionMessage(message));
  const result = decodeTransactionMessage(new Uint8Array(bytes), 'stake.withdraw');
  assert.equal(result.status, 'FAIL');
  assert.equal(result.errorCode, 'STAKE_INSTRUCTION_DECODE_FAILED');
});

test('stake withdraw official builder produces deterministic legacy and v0 round-trip bytes', async () => {
  const scenario = loadScenarioFromFile('fixtures/stake-withdraw.json');
  assert.equal(scenario.flow, 'stake.withdraw');

  const msgA = buildStakeWithdrawMessage(scenario.input, { version: 'legacy' });
  const msgB = buildStakeWithdrawMessage(scenario.input, { version: 'legacy' });
  assert.deepEqual(msgA.messageBytes, msgB.messageBytes);
  assert.equal(msgA.base64, msgB.base64);

  const decodedLegacy = decodeTransactionMessage(msgA.messageBytes, 'stake.withdraw');
  assert.equal(decodedLegacy.ok, true);
  assert.equal(decodedLegacy.decoded?.version, 'legacy');
  assert.equal(decodedLegacy.decoded?.programAddress, STAKE_PROGRAM_ADDRESS);
  assert.equal(decodedLegacy.decoded?.args.amountLamports, '1500000000');

  const msgV0 = buildStakeWithdrawMessage(scenario.input, { version: 'v0' });
  const decodedV0 = decodeTransactionMessage(msgV0.messageBytes, 'stake.withdraw');
  assert.equal(decodedV0.ok, true);
  assert.equal(decodedV0.decoded?.version, 'v0');
  assert.equal(decodedV0.decoded?.args.amountLamports, '1500000000');

  const stakeIdl = loadIdlFromFile(scenario.idlPath);
  const preview = await renderInstructionPreview(
    stakeIdl,
    decodedLegacy.instruction!,
    'stake.withdraw',
  );
  assert.equal(preview.ok, true);
  assert.equal(preview.roles?.fieldValues.amount, '1.5 SOL');
  assert.equal(preview.roles?.fieldValues.recipient, scenario.expect.recipient);
});

test('legacy stake withdraw Clock sysvar layout is guarded BEFORE parseWithdrawInstruction', async () => {
  const scenario = loadScenarioFromFile('fixtures/legacy-stake-withdraw-bug.json');
  assert.equal(scenario.flow, 'stake.withdraw');

  const ix = buildStakeWithdrawInstruction(scenario.input, {
    injectLegacyStakeClockLayout: true,
  });
  assert.equal(ix.accounts[2]?.address, CLOCK_SYSVAR_ADDRESS);

  const report = await verifyScenario(scenario);
  assert.equal(report.overallStatus, 'UNVERIFIABLE');
  assert.equal(report.exitCode, 1);
  assert.equal(report.messageLayer.status, 'UNVERIFIABLE');
  assert.equal(report.messageLayer.errorCode, 'UNSUPPORTED_STAKE_WITHDRAW_LAYOUT');
  assert.equal(report.messageLayer.decoded?.layoutWarning, 'UNSUPPORTED_STAKE_WITHDRAW_LAYOUT');
  assert.equal(report.previewLayer.status, 'UNVERIFIABLE');
});

test('v0 transaction message containing Address Lookup Tables is rejected as UNSUPPORTED_V0_WITH_ALT', async () => {
  const scenario = loadScenarioFromFile('fixtures/stake-withdraw.json');
  assert.equal(scenario.flow, 'stake.withdraw');

  // Build a real compiled v0 message with a non-empty addressTableLookups entry
  const baseV0 = compileTransactionMessage(
    pipe(
      createTransactionMessage({ version: 0 }),
      (m) => setTransactionMessageFeePayer(address(scenario.input.feePayer), m),
      (m) =>
        setTransactionMessageLifetimeUsingBlockhash(
          { blockhash: blockhash(scenario.input.blockhash), lastValidBlockHeight: 0n },
          m,
        ),
    ),
  );

  const v0WithAlt = {
    ...baseV0,
    addressTableLookups: [
      {
        lookupTableAddress: address('4ztXabmmKCjCFyZ3vxZUcGDdNfVgFZvHeVTd6GmjLehS'),
        writableIndexes: [0],
        readonlyIndexes: [],
      },
    ],
  };

  const rawBytes = new Uint8Array(
    getCompiledTransactionMessageEncoder().encode(v0WithAlt),
  );

  const decoded = decodeTransactionMessage(rawBytes, 'stake.withdraw');
  assert.equal(decoded.ok, false);
  assert.equal(decoded.status, 'UNVERIFIABLE');
  assert.equal(decoded.errorCode, 'UNSUPPORTED_V0_WITH_ALT');

  const report = await verifyScenario(scenario, {
    compiledMessageOverride: rawBytes,
  });
  assert.equal(report.overallStatus, 'UNVERIFIABLE');
  assert.equal(report.exitCode, 1);
  assert.equal(report.messageLayer.errorCode, 'UNSUPPORTED_V0_WITH_ALT');
});
