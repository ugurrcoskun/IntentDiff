export type CheckStatus = 'PASS' | 'FAIL' | 'UNVERIFIABLE';
export type MutationStatus = 'VISIBLE_CHANGE' | 'BLIND_SPOT' | 'UNVERIFIABLE';
export type FlowKind = 'swap.exactIn' | 'stake.withdraw';

export interface FieldComparison {
  field: string;
  label: string;
  expected: string;
  actual: string | null;
  status: CheckStatus;
  reason?: string;
}

export interface DecodedAccountInfo {
  name: string;
  address: string;
  role: string;
}

export interface DecodedMessageSummary {
  version: 'legacy' | 'v0';
  programAddress: string;
  instructionName: string;
  accounts: DecodedAccountInfo[];
  args: Record<string, string>;
  rawMessageBase64: string;
  rawMessageHexPreview: string;
  layoutWarning?: string;
}

export interface PreviewField {
  label: string;
  value: string;
  raw?: string;
}

export interface PreviewSummary {
  engine: '@codama/dynamic-instructions@1.0.0';
  intent: string | null;
  interpolatedIntent: string | null;
  fields: PreviewField[];
  renderedText: string | null;
}

export interface MutationFinding {
  targetField: string;
  mutationDescription: string;
  messageChanged: boolean;
  baselineMessageValue: string;
  mutatedMessageValue: string;
  baselinePreviewValue: string | null;
  mutatedPreviewValue: string | null;
  baselineRenderedText: string | null;
  mutatedRenderedText: string | null;
  status: MutationStatus;
  explanation: string;
}

export interface IntentDiffReport {
  schemaVersion: '1.0.0';
  scenarioId: string;
  scenarioTitle: string;
  flow: FlowKind;
  timestamp: string;
  overallStatus: CheckStatus;
  exitCode: 0 | 1 | 2;
  intent: Record<string, string>;
  messageLayer: {
    status: CheckStatus;
    decoded: DecodedMessageSummary | null;
    comparisons: FieldComparison[];
    errorCode?: string;
    errorMessage?: string;
  };
  previewLayer: {
    status: CheckStatus;
    preview: PreviewSummary | null;
    comparisons: FieldComparison[];
    errorCode?: string;
    errorMessage?: string;
  };
  mutations: {
    executed: boolean;
    status: CheckStatus;
    blindSpotCount: number;
    findings: MutationFinding[];
  };
  summaryLine: string;
}

export type FaultInjection = {
  builderWrongMinOutSol?: string;
  builderWrongAmountSol?: string;
  idlWrongDecimals?: number;
  idlHideField?: 'minAmountOut' | 'recipient' | 'amount';
  injectLegacyStakeClockLayout?: boolean;
  injectExtraSigner?: string;
};

export interface PresetDescriptor {
  id: string;
  title: string;
  badge: string;
  flow: FlowKind;
  description: string;
  expectedOutcome: 'PASS' | 'FAIL' | 'UNVERIFIABLE';
  faults?: FaultInjection;
}

export interface Srfc41InstructionStep {
  index: number;
  programName: string;
  programAddress: string;
  instructionName: string;
  category: 'scaffolding' | 'value_flow' | 'hidden_risk';
  summary: string;
  valueDelta?: {
    asset: string;
    direction: 'out' | 'in' | 'authority';
    amountText: string;
    target?: string;
  };
  flaggedRisk?: string;
}

export interface Srfc41FlowReport {
  scenarioName: string;
  maliciousInjected: boolean;
  rawInstructionCount: number;
  collapsedIntentCount: number;
  collapsedSentence: string;
  netFlows: { asset: string; direction: 'out' | 'in'; amountText: string }[];
  steps: Srfc41InstructionStep[];
  hiddenRisks: string[];
  status: 'SAFE_COLLAPSE' | 'RISK_DETECTED';
}

export type SolanaCluster = 'devnet' | 'mainnet-beta';

export type LiveInstructionClearSigningStatus =
  | 'VERIFIED_PREVIEW'
  | 'GUARDED_LAYOUT'
  | 'NO_IDL_AVAILABLE'
  | 'UNRESOLVED_ALT';

export interface LiveTxInstructionReport {
  index: number;
  programAddress: string;
  programLabel: string;
  accountCount: number;
  accounts: { index: number; address: string; role: string }[];
  dataHex: string;
  dataLength: number;
  clearSigningStatus: LiveInstructionClearSigningStatus;
  preview: PreviewSummary | null;
  warning?: string;
  errorCode?: string;
}

export interface LiveChainInspectionReport {
  signature: string;
  cluster: SolanaCluster;
  rpcEndpoint: string;
  explorerUrl: string;
  slot: number | null;
  blockTime: number | null;
  txStatus: 'CONFIRMED' | 'FAILED_ON_CHAIN';
  messageVersion: 'legacy' | 'v0';
  addressTableLookupCount: number;
  feePayer: string | null;
  signerCount: number;
  signers: string[];
  instructionCount: number;
  clearSignedCount: number;
  blindSigningCount: number;
  guardedCount: number;
  rawMessageBase64: string;
  rawMessageHexPreview: string;
  instructions: LiveTxInstructionReport[];
  overallVerdict:
    | 'CLEAR_SIGNED'
    | 'PARTIAL_BLIND_SIGNING'
    | 'GUARDED_WARNING'
    | 'UNVERIFIABLE';
  summaryLine: string;
}

// --- Additive Core Engine Contracts (compatible with locked types above) ---

export type MessageVersion = 'legacy' | 'v0';

export interface SwapExactInInput {
  programAddress: string;
  amountInUsdc: string;
  minAmountOutSol: string;
  user: string;
  sourceTokenAccount: string;
  destinationTokenAccount: string;
  recipient: string;
  pool: string;
  feePayer: string;
  blockhash: string;
}

export interface SwapExactInExpect {
  program: string;
  instruction: 'swapExactIn';
  amountInAtomic: string;
  minAmountOutLamports: string;
  recipient: string;
  displayFields: string[];
}

export interface SwapExactInMutations {
  amountInUsdc?: string;
  minAmountOutSol?: string;
  recipient?: string;
  extraSigner?: string;
}

export interface SwapExactInScenario {
  id: string;
  title: string;
  flow: 'swap.exactIn';
  idlPath: string;
  description?: string;
  reference?: string;
  input: SwapExactInInput;
  expect: SwapExactInExpect;
  mutations?: SwapExactInMutations;
  faults?: FaultInjection;
}

export interface StakeWithdrawInput {
  amountSol: string;
  stake: string;
  recipient: string;
  withdrawAuthority: string;
  lockupAuthority?: string;
  feePayer: string;
  blockhash: string;
}

export interface StakeWithdrawExpect {
  program: string;
  instruction: 'withdraw';
  amountLamports: string;
  recipient: string;
  displayFields: string[];
}

export interface StakeWithdrawMutations {
  amountSol?: string;
  recipient?: string;
  extraSigner?: string;
}

export interface StakeWithdrawScenario {
  id: string;
  title: string;
  flow: 'stake.withdraw';
  idlPath: string;
  description?: string;
  reference?: string;
  input: StakeWithdrawInput;
  expect: StakeWithdrawExpect;
  mutations?: StakeWithdrawMutations;
  faults?: FaultInjection;
}

export type ScenarioFixture = SwapExactInScenario | StakeWithdrawScenario;

export interface CompiledMessageArtifact {
  version: MessageVersion;
  messageBytes: Uint8Array;
  base64: string;
  hexPreview: string;
}

export interface VerifyScenarioOptions {
  idlOverride?: unknown;
  idlPathOverride?: string;
  faults?: FaultInjection;
  mutate?: boolean;
  includeExtraSigner?: boolean;
  messageVersion?: MessageVersion;
  baseDir?: string;
  compiledMessageOverride?: Uint8Array;
}

export interface MutateScenarioOptions {
  idlOverride?: unknown;
  idlPathOverride?: string;
  faults?: FaultInjection;
  targets?: string[];
  includeExtraSigner?: boolean;
  messageVersion?: MessageVersion;
  baseDir?: string;
}

export interface PresetRunResult {
  id: string;
  label: string;
  descriptor: PresetDescriptor;
  report: IntentDiffReport;
}

export interface Srfc41Options {
  injectUnplannedRisk?: boolean;
  injectMalicious?: boolean;
  riskKind?: 'approve' | 'transfer';
  amountInUsdc?: string;
  minAmountOutSol?: string;
  recipient?: string;
  unplannedTarget?: string;
}

