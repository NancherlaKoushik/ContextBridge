export { generateAllContext, generateProfile, readAllContext, initContextDir } from "./context/generator.js";
export {
  generateArchitectureMd,
  generateConventionsMd,
  generateDependenciesMd,
  generateKeyDecisionsMd,
} from "./context/generator.js";
export { computeDiff, loadPreviousContext, generateDiffSummary } from "./diff/context-diff.js";
export { computeQualityReport } from "./quality/quality-score.js";
export { generateSystemPrompt, generateCompactPrompt } from "./prompt/prompt-generator.js";
export type { PromptTemplate } from "./prompt/prompt-generator.js";
export { detectProjectInfo, listSourceFiles, contextExists } from "./utils/file-utils.js";
export type { ContextProfile, ContextFile, ContextDiff, QualityReport, ProjectInfo } from "./types.js";
export { CONTEXT_DIR, CONTEXT_FILES, CONTEXT_FILE_HEADERS } from "./constants.js";
