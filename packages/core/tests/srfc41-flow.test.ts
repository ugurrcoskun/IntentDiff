import assert from 'node:assert/strict';
import test from 'node:test';
import {
  analyzeSrfc41,
  reduceSrfc41Steps,
  TOKEN_PROGRAM,
  COMPUTE_BUDGET_PROGRAM,
} from '../src/index.js';

test('sRFC 41 clean 5-instruction local unsigned swap collapses into 1 net user intent', () => {
  const report = analyzeSrfc41();
  assert.equal(report.rawInstructionCount, 5);
  assert.equal(report.collapsedIntentCount, 1);
  assert.equal(report.maliciousInjected, false);
  assert.equal(report.status, 'SAFE_COLLAPSE');
  assert.equal(report.hiddenRisks.length, 0);
  assert.equal(report.steps.filter((s) => s.category === 'scaffolding').length, 4);
  assert.equal(report.steps.filter((s) => s.category === 'value_flow').length, 1);
  assert.equal(report.netFlows.length, 2);
  assert.ok(report.collapsedSentence.includes('100 USDC'));
  assert.ok(report.collapsedSentence.includes('0.62 SOL'));
});

test('sRFC 41 flags inert unplanned approval risk descriptor as RISK_DETECTED', () => {
  const report = analyzeSrfc41({
    injectUnplannedRisk: true,
    riskKind: 'approve',
  });
  assert.equal(report.rawInstructionCount, 5);
  assert.equal(report.maliciousInjected, true);
  assert.equal(report.status, 'RISK_DETECTED');
  assert.equal(report.hiddenRisks.length, 1);
  assert.ok(report.hiddenRisks[0]!.includes('Approve'));
  const riskStep = report.steps.find((s) => s.category === 'hidden_risk');
  assert.ok(riskStep);
  assert.equal(riskStep.instructionName, 'Approve');
  assert.equal(riskStep.valueDelta?.direction, 'authority');
});

test('sRFC 41 flags inert unplanned transfer risk descriptor as RISK_DETECTED', () => {
  const report = analyzeSrfc41({
    injectMalicious: true,
    riskKind: 'transfer',
  });
  assert.equal(report.rawInstructionCount, 5);
  assert.equal(report.maliciousInjected, true);
  assert.equal(report.status, 'RISK_DETECTED');
  assert.equal(report.hiddenRisks.length, 1);
  assert.ok(report.hiddenRisks[0]!.includes('Transfer'));
  const riskStep = report.steps.find((s) => s.category === 'hidden_risk');
  assert.ok(riskStep);
  assert.equal(riskStep.instructionName, 'Transfer');
});

test('sRFC 41 derives the displayed amounts from the compiled swap', () => {
  const report = analyzeSrfc41({ amountInUsdc: '25.123456', minAmountOutSol: '0.123456789' });
  assert.deepEqual(report.netFlows, [
    { asset: 'USDC', direction: 'out', amountText: '25.123456 USDC' },
    { asset: 'SOL', direction: 'in', amountText: 'at least 0.123456789 SOL' },
  ]);
});

test('reduceSrfc41Steps flags undeclared token instruction even when mixed with scaffolding', () => {
  const report = reduceSrfc41Steps(
    'Custom Descriptor Test',
    [
      {
        index: 0,
        programName: 'ComputeBudget',
        programAddress: COMPUTE_BUDGET_PROGRAM,
        instructionName: 'SetComputeUnitLimit',
        summary: 'Compute limit',
        declaredInIntent: true,
      },
      {
        index: 1,
        programName: 'TokenProgram',
        programAddress: TOKEN_PROGRAM,
        instructionName: 'Transfer',
        summary: 'Inert unplanned transfer descriptor',
        valueDelta: {
          asset: 'USDC',
          direction: 'out',
          amountText: '250 USDC',
          target: 'HWNak36NDrCwmJWm3zaDPsyHk4hyc5SXrw43Ekc3s2Ev',
        },
        declaredInIntent: true,
      },
    ],
    'DbTxNudxvQENY5RCsXSMLjG9xnUkMqHNV3fkhmazoJYf',
  );
  assert.equal(report.status, 'RISK_DETECTED');
  assert.equal(report.hiddenRisks.length, 1);
});
