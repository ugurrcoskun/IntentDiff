import assert from 'node:assert/strict';
import test from 'node:test';
import {
  SWAP_EXACT_IN_DISCRIMINATOR_HEX,
  buildSwapExactInInstruction,
  buildSwapExactInMessage,
  comparePreviewAmountRole,
  decodeTransactionMessage,
  extractStructuredPreviewRoles,
  loadIdlFromFile,
  loadScenarioFromFile,
  parseSwapExactInInstruction,
  renderInstructionPreview,
} from '../src/index.js';

test('swapExactIn binary layout, Anchor discriminator, and legacy/v0 round-trip', async () => {
  const scenario = loadScenarioFromFile('fixtures/swap-usdc-sol.json');
  assert.equal(scenario.flow, 'swap.exactIn');
  assert.equal(SWAP_EXACT_IN_DISCRIMINATOR_HEX, '68688356a1bdb4d8');

  const ix = buildSwapExactInInstruction(scenario.input);
  assert.equal(ix.data.length, 24);
  const parsed = parseSwapExactInInstruction(ix);
  assert.equal(parsed.data.amountIn, 100_000_000n);
  assert.equal(parsed.data.minAmountOut, 620_000_000n);
  assert.equal(parsed.accounts.recipient.address, scenario.expect.recipient);

  for (const version of ['legacy', 'v0'] as const) {
    const compiled = buildSwapExactInMessage(scenario.input, { version });
    const decoded = decodeTransactionMessage(compiled.messageBytes, 'swap.exactIn');
    assert.equal(decoded.ok, true);
    assert.equal(decoded.decoded?.version, version);
    assert.equal(decoded.decoded?.args.amountInAtomic, '100000000');
    assert.equal(decoded.decoded?.args.minAmountOutLamports, '620000000');
    assert.equal(
      decoded.decoded?.accounts.find((a) => a.name === 'recipient')?.address,
      scenario.expect.recipient,
    );
  }
});

test('structured per-role preview comparison catches swapped roles (never substring checks)', async () => {
  const scenario = loadScenarioFromFile('fixtures/swap-usdc-sol.json');
  assert.equal(scenario.flow, 'swap.exactIn');
  const swapIdl = loadIdlFromFile(scenario.idlPath);
  const compiled = buildSwapExactInMessage(scenario.input);
  const decoded = decodeTransactionMessage(compiled.messageBytes, 'swap.exactIn');
  assert.equal(decoded.ok, true);

  const rendered = await renderInstructionPreview(
    swapIdl,
    decoded.instruction!,
    'swap.exactIn',
  );
  assert.equal(rendered.ok, true);
  assert.equal(rendered.preview?.engine, '@codama/dynamic-instructions@1.0.0');
  assert.equal(rendered.roles?.fieldValues.amountIn, '100 USDC');
  assert.equal(rendered.roles?.fieldValues.minAmountOut, '0.62 SOL');
  assert.equal(rendered.roles?.fieldValues.recipient, scenario.expect.recipient);

  // Adversarial check: swap the values between "Amount In" and "Minimum Output"
  // A naive substring check on renderedText would falsely PASS because both "100 USDC"
  // and "0.62 SOL" are still present somewhere in the text!
  const swappedPreview = {
    ...rendered.preview!,
    fields: rendered.preview!.fields.map((f) => {
      if (f.label === 'Amount In') return { ...f, value: '0.62 SOL' };
      if (f.label === 'Minimum Output') return { ...f, value: '100 USDC' };
      return f;
    }),
  };
  const swappedRoles = extractStructuredPreviewRoles(
    swappedPreview,
    swapIdl,
    'swap.exactIn',
  );

  const amountInCheck = comparePreviewAmountRole({
    role: 'amountIn',
    label: 'Amount In (Preview)',
    expectedAtomic: 100_000_000n,
    expectedDecimals: 6,
    expectedUnit: 'USDC',
    roles: swappedRoles,
  });
  const minOutCheck = comparePreviewAmountRole({
    role: 'minAmountOut',
    label: 'Minimum Output (Preview)',
    expectedAtomic: 620_000_000n,
    expectedDecimals: 9,
    expectedUnit: 'SOL',
    roles: swappedRoles,
  });

  assert.equal(amountInCheck.status, 'FAIL');
  assert.equal(minOutCheck.status, 'FAIL');
});
