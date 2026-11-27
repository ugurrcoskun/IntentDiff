import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildStakeWithdrawMessage,
  buildSwapExactInMessage,
  inspectLiveTransaction,
  inspectWireTransactionBytes,
  loadScenarioFromFile,
  ScenarioValidationError,
} from '../src/index.js';

test('inspectWireTransactionBytes renders verified Codama preview for SwapExactIn message', async () => {
  const scenario = loadScenarioFromFile('fixtures/swap-usdc-sol.json');
  assert.equal(scenario.flow, 'swap.exactIn');
  const { messageBytes } = buildSwapExactInMessage(scenario.input);

  const report = await inspectWireTransactionBytes(messageBytes, {
    signature:
      '5xFakeSigForUnitTestingIntentDiffSwap11111111111111111111111111111111111111111111111111',
    cluster: 'devnet',
    slot: 123456789,
  });

  assert.equal(report.overallVerdict, 'CLEAR_SIGNED');
  assert.equal(report.clearSignedCount, 1);
  assert.equal(report.guardedCount, 0);
  assert.equal(report.instructions.length, 1);
  assert.equal(report.instructions[0]?.clearSigningStatus, 'VERIFIED_PREVIEW');
  assert.match(
    report.instructions[0]?.preview?.interpolatedIntent ?? '',
    /Swap 100 USDC for at least 0\.62 SOL/,
  );
});

test('inspectWireTransactionBytes renders verified Codama preview for modern Stake Withdraw', async () => {
  const scenario = loadScenarioFromFile('fixtures/stake-withdraw.json');
  assert.equal(scenario.flow, 'stake.withdraw');
  const { messageBytes } = buildStakeWithdrawMessage(scenario.input);

  const report = await inspectWireTransactionBytes(messageBytes, {
    signature:
      '4xFakeSigForUnitTestingStakeWithdraw111111111111111111111111111111111111111111111111111',
    cluster: 'mainnet-beta',
  });

  assert.equal(report.overallVerdict, 'CLEAR_SIGNED');
  assert.equal(report.clearSignedCount, 1);
  assert.equal(report.instructions[0]?.programLabel, 'Solana Stake Program');
  assert.match(
    report.instructions[0]?.preview?.interpolatedIntent ?? '',
    /Withdraw 1\.5 SOL/,
  );
});

test('inspectWireTransactionBytes guards legacy Stake Withdraw Clock sysvar layout', async () => {
  const scenario = loadScenarioFromFile('fixtures/legacy-stake-withdraw-bug.json');
  assert.equal(scenario.flow, 'stake.withdraw');
  const { messageBytes } = buildStakeWithdrawMessage(scenario.input, {
    faults: { injectLegacyStakeClockLayout: true },
  });

  const report = await inspectWireTransactionBytes(messageBytes, {
    signature:
      '3xFakeSigForLegacyClockSysvarTest11111111111111111111111111111111111111111111111111111',
    cluster: 'devnet',
  });

  assert.equal(report.overallVerdict, 'GUARDED_WARNING');
  assert.equal(report.guardedCount, 1);
  assert.equal(report.instructions[0]?.clearSigningStatus, 'GUARDED_LAYOUT');
  assert.equal(
    report.instructions[0]?.errorCode,
    'UNSUPPORTED_STAKE_WITHDRAW_LAYOUT',
  );
});

test('inspectLiveTransaction rejects invalid signature format before network call', async () => {
  await assert.rejects(
    () => inspectLiveTransaction('not-a-valid-sig', 'devnet'),
    (err: unknown) =>
      err instanceof ScenarioValidationError && err.code === 'INVALID_SIGNATURE',
  );
});
