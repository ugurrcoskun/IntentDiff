import assert from 'node:assert/strict';
import test from 'node:test';
import {
  loadScenarioFromFile,
  mutateScenario,
} from '../src/index.js';

test('healthy swap and stake baseline mutations achieve strict isolation and zero false-positive blind spots', async () => {
  const swap = loadScenarioFromFile('fixtures/swap-usdc-sol.json');
  const swapRes = await mutateScenario(swap);
  assert.equal(swapRes.executed, true);
  assert.equal(swapRes.status, 'PASS');
  assert.equal(swapRes.blindSpotCount, 0);
  assert.deepEqual(
    swapRes.findings.map((f) => f.targetField),
    ['amountIn', 'minAmountOut', 'recipient'],
  );
  for (const f of swapRes.findings) {
    assert.equal(f.messageChanged, true);
    assert.equal(f.status, 'VISIBLE_CHANGE');
    assert.notEqual(f.baselinePreviewValue, f.mutatedPreviewValue);
  }

  const stake = loadScenarioFromFile('fixtures/stake-withdraw.json');
  const stakeRes = await mutateScenario(stake);
  assert.equal(stakeRes.executed, true);
  assert.equal(stakeRes.status, 'PASS');
  assert.equal(stakeRes.blindSpotCount, 0);
  assert.deepEqual(
    stakeRes.findings.map((f) => f.targetField),
    ['amount', 'recipient'],
  );
  for (const f of stakeRes.findings) {
    assert.equal(f.messageChanged, true);
    assert.equal(f.status, 'VISIBLE_CHANGE');
  }
});

test('hiding minAmountOut, recipient, or amount triggers exact targeted BLIND_SPOT without affecting other fields', async () => {
  const swap = loadScenarioFromFile('fixtures/swap-usdc-sol.json');

  const hideMinOut = await mutateScenario(swap, {
    faults: { idlHideField: 'minAmountOut' },
  });
  assert.equal(hideMinOut.status, 'FAIL');
  assert.equal(hideMinOut.blindSpotCount, 1);
  assert.equal(
    hideMinOut.findings.find((f) => f.targetField === 'minAmountOut')?.status,
    'BLIND_SPOT',
  );
  assert.equal(
    hideMinOut.findings.find((f) => f.targetField === 'amountIn')?.status,
    'VISIBLE_CHANGE',
  );
  assert.equal(
    hideMinOut.findings.find((f) => f.targetField === 'recipient')?.status,
    'VISIBLE_CHANGE',
  );

  const hideRecipient = await mutateScenario(swap, {
    faults: { idlHideField: 'recipient' },
  });
  assert.equal(hideRecipient.status, 'FAIL');
  assert.equal(hideRecipient.blindSpotCount, 1);
  assert.equal(
    hideRecipient.findings.find((f) => f.targetField === 'recipient')?.status,
    'BLIND_SPOT',
  );

  const stake = loadScenarioFromFile('fixtures/stake-withdraw.json');
  const hideAmount = await mutateScenario(stake, {
    faults: { idlHideField: 'amount' },
  });
  assert.equal(hideAmount.status, 'FAIL');
  assert.equal(hideAmount.blindSpotCount, 1);
  assert.equal(
    hideAmount.findings.find((f) => f.targetField === 'amount')?.status,
    'BLIND_SPOT',
  );
  assert.equal(
    hideAmount.findings.find((f) => f.targetField === 'recipient')?.status,
    'VISIBLE_CHANGE',
  );
});

test('extraSigner mutation truthfully reflects real Codama 1.0.0 remaining-account blind spot', async () => {
  // On Swap (5 declared accounts), injecting a 6th signer is completely omitted by Codama 1.0.0 -> BLIND_SPOT
  const swap = loadScenarioFromFile('fixtures/swap-usdc-sol.json');
  const swapExtra = await mutateScenario(swap, {
    targets: ['extraSigner'],
  });
  assert.equal(swapExtra.status, 'FAIL');
  assert.equal(swapExtra.blindSpotCount, 1);
  assert.equal(swapExtra.findings[0]?.targetField, 'extraSigner');
  assert.equal(swapExtra.findings[0]?.messageChanged, true);
  assert.equal(swapExtra.findings[0]?.status, 'BLIND_SPOT');
  assert.equal(
    swapExtra.findings[0]?.baselineRenderedText,
    swapExtra.findings[0]?.mutatedRenderedText,
  );

  // On Stake without lockupAuthority, a 4th signer occupies the optional lockupAuthority slot in stake.idl.json
  // so Codama 1.0.0 surfaces it in fallback fields as "Lockup Authority" (truthful VISIBLE_CHANGE).
  const stake = loadScenarioFromFile('fixtures/stake-withdraw.json');
  assert.equal(stake.flow, 'stake.withdraw');
  const stakeSlot3 = await mutateScenario(stake, {
    targets: ['extraSigner'],
  });
  assert.equal(stakeSlot3.findings[0]?.messageChanged, true);
  assert.equal(stakeSlot3.findings[0]?.status, 'VISIBLE_CHANGE');

  // When Stake ALREADY has lockupAuthority (4 accounts), injecting a 5th remaining signer is dropped by Codama 1.0.0 -> BLIND_SPOT!
  const stakeWithLockup = {
    ...stake,
    input: {
      ...stake.input,
      lockupAuthority: '5Z3ftpp3deUA5efjb4fjK8T48Cmyaxx2rrX6WxX6iiyq',
    },
  };
  const stakeRemaining = await mutateScenario(stakeWithLockup, {
    targets: ['extraSigner'],
  });
  assert.equal(stakeRemaining.status, 'FAIL');
  assert.equal(stakeRemaining.blindSpotCount, 1);
  assert.equal(stakeRemaining.findings[0]?.status, 'BLIND_SPOT');
});

test('builder ignoring mutated field reports UNVERIFIABLE with messageChanged=false', async () => {
  const swap = loadScenarioFromFile('fixtures/swap-usdc-sol.json');
  const ignoredRes = await mutateScenario(swap, {
    faults: { builderWrongMinOutSol: '0.60' },
    targets: ['minAmountOut'],
  });
  assert.equal(ignoredRes.status, 'UNVERIFIABLE');
  assert.equal(ignoredRes.findings[0]?.messageChanged, false);
  assert.equal(ignoredRes.findings[0]?.status, 'UNVERIFIABLE');
});
