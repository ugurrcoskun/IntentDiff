import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  formatMarkdown,
  loadScenarioFromFile,
  runCli,
  runPreset,
  runPresets,
  verifyScenario,
  verifyScenarioFile,
} from '../src/index.js';

test('all 5 live presets return exact independent-layer verdicts', async () => {
  const results = await runPresets();
  assert.equal(results.length, 5);

  const byId = new Map(results.map((r) => [r.id, r]));

  // 1. Healthy Swap -> PASS
  const passPreset = byId.get('swap-pass')!;
  assert.equal(passPreset.report.overallStatus, 'PASS');
  assert.equal(passPreset.report.exitCode, 0);
  assert.equal(passPreset.report.messageLayer.status, 'PASS');
  assert.equal(passPreset.report.previewLayer.status, 'PASS');
  assert.equal(passPreset.report.mutations.executed, true);
  assert.equal(passPreset.report.mutations.blindSpotCount, 0);

  // 2. Builder Bug -> Message FAIL, Preview PASS (independent layers!)
  const builderPreset = byId.get('swap-builder-bug')!;
  assert.equal(builderPreset.report.overallStatus, 'FAIL');
  assert.equal(builderPreset.report.exitCode, 1);
  assert.equal(builderPreset.report.messageLayer.status, 'FAIL');
  assert.equal(builderPreset.report.previewLayer.status, 'PASS');
  assert.equal(
    builderPreset.report.previewLayer.preview?.fields.find(
      (f) => f.label === 'Minimum Output',
    )?.value,
    '0.6 SOL',
  );

  // 3. IDL Decimals Drift -> Message PASS, Preview FAIL (6.2 SOL)
  const decimalsPreset = byId.get('swap-decimals-drift')!;
  assert.equal(decimalsPreset.report.overallStatus, 'FAIL');
  assert.equal(decimalsPreset.report.exitCode, 1);
  assert.equal(decimalsPreset.report.messageLayer.status, 'PASS');
  assert.equal(decimalsPreset.report.previewLayer.status, 'FAIL');
  assert.equal(
    decimalsPreset.report.previewLayer.preview?.fields.find(
      (f) => f.label === 'Minimum Output',
    )?.value,
    '6.2 SOL',
  );

  // 4. Hidden minAmountOut Blind Spot -> Preview FAIL + Mutation BLIND_SPOT
  const blindSpotPreset = byId.get('swap-blind-spot')!;
  assert.equal(blindSpotPreset.report.overallStatus, 'FAIL');
  assert.equal(blindSpotPreset.report.exitCode, 1);
  assert.equal(blindSpotPreset.report.messageLayer.status, 'PASS');
  assert.equal(blindSpotPreset.report.previewLayer.status, 'FAIL');
  assert.equal(blindSpotPreset.report.mutations.executed, true);
  assert.equal(blindSpotPreset.report.mutations.blindSpotCount, 1);
  assert.equal(
    blindSpotPreset.report.mutations.findings.find(
      (f) => f.targetField === 'minAmountOut',
    )?.status,
    'BLIND_SPOT',
  );

  // 5. Legacy Stake Clock Sysvar Regression -> UNVERIFIABLE
  const legacyPreset = byId.get('stake-legacy-clock-bug')!;
  assert.equal(legacyPreset.report.overallStatus, 'UNVERIFIABLE');
  assert.equal(legacyPreset.report.exitCode, 1);
  assert.equal(
    legacyPreset.report.messageLayer.errorCode,
    'UNSUPPORTED_STAKE_WITHDRAW_LAYOUT',
  );
  assert.equal(legacyPreset.report.mutations.findings[0]?.targetField, 'extraSigner');
  assert.equal(legacyPreset.report.mutations.findings[0]?.status, 'BLIND_SPOT');
});

test('runPreset throws on unknown preset id and baseline stake passes with mutate', async () => {
  await assert.rejects(() => runPreset('non-existent-preset'), /Unknown preset/);

  const stakeReport = await verifyScenarioFile('fixtures/stake-withdraw.json', {
    mutate: true,
  });
  assert.equal(stakeReport.overallStatus, 'PASS');
  assert.equal(stakeReport.exitCode, 0);
  assert.equal(stakeReport.mutations.blindSpotCount, 0);
});

test('adversarial extra signer injection fails both message signer check and Codama preview visibility', async () => {
  const scenario = loadScenarioFromFile('fixtures/swap-usdc-sol.json');
  const extraSigner = 'BvLrDFbnJBU1NB14Bp7XSKzDGGL3X2nSRemy2n39bqmi';

  const report = await verifyScenario(scenario, {
    faults: { injectExtraSigner: extraSigner },
  });

  assert.equal(report.overallStatus, 'FAIL');
  assert.equal(report.exitCode, 1);
  assert.equal(report.messageLayer.status, 'FAIL');
  assert.equal(
    report.messageLayer.comparisons.find((c) => c.field === 'signers')?.status,
    'FAIL',
  );
  assert.equal(report.previewLayer.status, 'FAIL');
  assert.equal(
    report.previewLayer.comparisons.find((c) => c.field === 'extraSigner')?.status,
    'FAIL',
  );
});

test('CLI supports --all (exit 0), --preset all (exit 1), --format, --out, GITHUB_STEP_SUMMARY, and exit 2 on invalid input', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'intentdiff-cli-'));
  const outJsonPath = path.join(tmpDir, 'report.json');
  const summaryPath = path.join(tmpDir, 'step-summary.md');

  try {
    // 1. Baseline --all --check --mutate -> exit 0
    const out1: string[] = [];
    const codeAll = await runCli(['--all', '--check', '--mutate', '--format', 'json', '--out', outJsonPath], {
      stdout: (t) => out1.push(t),
      stderr: () => {},
      env: { GITHUB_STEP_SUMMARY: summaryPath },
    });
    assert.equal(codeAll, 0);
    const parsedAll = JSON.parse(fs.readFileSync(outJsonPath, 'utf8'));
    assert.equal(Array.isArray(parsedAll), true);
    assert.equal(parsedAll.length, 2);
    const summaryText = fs.readFileSync(summaryPath, 'utf8');
    assert.ok(summaryText.includes('IntentDiff Studio'));

    // 2. --preset all -> intentionally exit 1
    const outPresets: string[] = [];
    const codePresets = await runCli(['--preset', 'all', '--format', 'markdown'], {
      stdout: (t) => outPresets.push(t),
      stderr: () => {},
      env: {},
    });
    assert.equal(codePresets, 1);
    assert.ok(outPresets.join('\n').includes('BLIND_SPOT'));

    // 3. Legacy regression fixture -> exit 1
    const codeLegacy = await runCli(['fixtures/legacy-stake-withdraw-bug.json', '--check'], {
      stdout: () => {},
      stderr: () => {},
      env: {},
    });
    assert.equal(codeLegacy, 1);

    // 4. Malformed fixture JSON -> exit 2
    const brokenPath = path.join(tmpDir, 'broken.json');
    fs.writeFileSync(brokenPath, '{ invalid json', 'utf8');
    const errBuf: string[] = [];
    const codeBroken = await runCli([brokenPath, '--check'], {
      stdout: () => {},
      stderr: (t) => errBuf.push(t),
      env: {},
    });
    assert.equal(codeBroken, 2);
    assert.ok(errBuf.join('\n').includes('INVALID_JSON'));

    // 5. Unknown preset -> exit 2
    const codeUnknown = await runCli(['--preset', 'does-not-exist'], {
      stdout: () => {},
      stderr: () => {},
      env: {},
    });
    assert.equal(codeUnknown, 2);

    // 6. formatMarkdown directly produces GitHub table
    const singleReport = await runPreset('swap-pass');
    const md = formatMarkdown(singleReport);
    assert.ok(md.includes('| Scenario | Flow | Message Layer |'));
    assert.ok(md.includes('✅ PASS'));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
