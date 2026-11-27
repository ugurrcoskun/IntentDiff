import type {
  CheckStatus,
  DecodedAccountInfo,
  DecodedMessageSummary,
  FaultInjection,
  FieldComparison,
  FlowKind,
  IntentDiffReport,
  LiveChainInspectionReport,
  LiveTxInstructionReport,
  MutationFinding,
  MutationStatus,
  PresetDescriptor,
  PreviewField,
  PreviewSummary,
  SolanaCluster,
  Srfc41FlowReport,
  Srfc41InstructionStep,
} from '@intentdiff/core';

export type {
  CheckStatus,
  DecodedAccountInfo,
  DecodedMessageSummary,
  FaultInjection,
  FieldComparison,
  FlowKind,
  IntentDiffReport,
  LiveChainInspectionReport,
  LiveTxInstructionReport,
  MutationFinding,
  MutationStatus,
  PresetDescriptor,
  PreviewField,
  PreviewSummary,
  SolanaCluster,
  Srfc41FlowReport,
  Srfc41InstructionStep,
};

export interface PresetRunEntry {
  id: string;
  label: string;
  descriptor: PresetDescriptor;
  report: IntentDiffReport;
  markdown: string;
}

export interface DevnetDeploymentInfo {
  network: string;
  programId: string;
  deploySignature?: string;
  sampleSwapSignature?: string;
  explorerUrl: string | null;
  deployed: boolean;
  note?: string;
}

export interface PresetsApiResponse {
  presets: PresetRunEntry[];
  generatedAt: string;
  engine: string;
  devnet: DevnetDeploymentInfo;
}

export interface AnalyzeRequestPayload {
  flow: FlowKind;
  presetId?: string;
  inputOverrides?: Record<string, string>;
  faults?: FaultInjection;
  runMutations?: boolean;
  compareBaseline?: boolean;
  customIdl?: Record<string, unknown>;
  customFixture?: {
    id?: string;
    title?: string;
    flow?: FlowKind;
    input?: Record<string, string>;
    expect?: Record<string, unknown>;
    mutations?: Record<string, string>;
  };
}

export interface AnalyzeApiResponse {
  report: IntentDiffReport;
  baselineReport?: IntentDiffReport;
  markdown: string;
  generatedAt: string;
}

export interface Srfc41RequestPayload {
  malicious: boolean;
  riskKind?: 'approve' | 'transfer';
}

export interface Srfc41ApiResponse {
  report: Srfc41FlowReport;
  generatedAt: string;
}

export interface TemplateBundleResponse {
  flow: FlowKind;
  idl: Record<string, unknown>;
  fixture: Record<string, unknown>;
}

export interface LiveInspectApiResponse {
  report: LiveChainInspectionReport;
  generatedAt: string;
}
