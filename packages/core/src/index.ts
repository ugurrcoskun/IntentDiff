export * from './types.js';

export {
  MAX_U64,
  ScenarioValidationError,
  applyIdlFaults,
  cloneIdl,
  formatAtomicToDecimal,
  loadIdlFromFile,
  loadScenarioFromFile,
  parseDecimalToAtomic,
  parseStrictU64String,
  resolveProjectPath,
  validateAddress,
  validateBlockhash,
  validateScenario,
} from './scenario.js';

export {
  CLOCK_SYSVAR_ADDRESS,
  STAKE_HISTORY_SYSVAR_ADDRESS,
  buildStakeWithdrawInstruction,
  buildStakeWithdrawMessage,
  formatHexPreview,
  type BuildStakeWithdrawOptions,
  type StakeWithdrawBuiltInstruction,
} from './builders/stake-withdraw.js';

export {
  SWAP_EXACT_IN_DISCRIMINATOR,
  SWAP_EXACT_IN_DISCRIMINATOR_HEX,
  buildSwapExactInInstruction,
  buildSwapExactInMessage,
  encodeSwapExactInData,
  parseSwapExactInInstruction,
  type BuildSwapExactInOptions,
  type ParsedSwapExactInInstruction,
  type SwapExactInBuiltInstruction,
} from './builders/swap-exact-in.js';

export {
  accountRoleToString,
  decodeTransactionMessage,
  isSignerRole,
  isSignerRoleString,
  type ConcreteInstruction,
  type MessageDecodeResult,
} from './message.js';

export {
  comparePreviewAddressRole,
  comparePreviewAmountRole,
  extractStructuredPreviewRoles,
  isAddressSurfacedInPreviewFields,
  parseFormattedAmount,
  renderInstructionPreview,
  type ParsedAmountDisplay,
  type PreviewRenderResult,
  type StructuredPreviewRoles,
} from './preview.js';

export { verifyScenario, verifyScenarioFile } from './verify.js';

export { mutateScenario } from './mutate.js';

export {
  PRESET_DESCRIPTORS,
  listPresets,
  runPreset,
  runPresets,
} from './presets.js';

export {
  ASSOCIATED_TOKEN_PROGRAM,
  COMPUTE_BUDGET_PROGRAM,
  INTENTDIFF_SWAP_PROGRAM,
  TOKEN_PROGRAM,
  analyzeSrfc41,
  reduceSrfc41Steps,
  type UnsignedInstructionDescriptor,
} from './srfc41-flow.js';

export {
  formatJson,
  formatMarkdown,
  formatTerminal,
} from './report.js';

export {
  runCli,
  type CliIo,
  type OutputFormat,
} from './cli.js';

export {
  inspectLiveTransaction,
  inspectWireTransactionBytes,
  type InspectWireTxOptions,
} from './rpc-inspect.js';
