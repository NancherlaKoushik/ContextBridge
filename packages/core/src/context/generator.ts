import { join } from "node:path";
import type { ContextProfile, ContextFile } from "../types.js";
import {
  CONTEXT_DIR,
  CONTEXT_FILES,
  CONTEXT_FILE_HEADERS,
  CONTEXTIGNORE_FILE,
  DEFAULT_CONTEXTIGNORE,
} from "../constants.js";
import {
  fileExists,
  ensureDir,
  writeFileContent,
  readFileContent,
  contextExists,
  getContextDir,
} from "../utils/file-utils.js";
import { detectProjectInfo } from "../utils/file-utils.js";
import { scanPackageJson, detectDevTools, categorizeDependencies } from "../scanner/package-analyzer.js";
import { detectLayers, detectEntryPoints } from "../scanner/structure-analyzer.js";
import { detectConventions } from "../scanner/convention-detector.js";

export async function initContextDir(rootDir: string): Promise<void> {
  const contextDir = await getContextDir(rootDir);
  await ensureDir(contextDir);

  if (!(await fileExists(join(contextDir, CONTEXTIGNORE_FILE)))) {
    await writeFileContent(
      join(contextDir, CONTEXTIGNORE_FILE),
      DEFAULT_CONTEXTIGNORE.join("\n") + "\n",
    );
  }

  for (const [name, header] of Object.entries(CONTEXT_FILE_HEADERS)) {
    const filePath = join(contextDir, name);
    if (!(await fileExists(filePath))) {
      await writeFileContent(filePath, header);
    }
  }
}

export async function generateProfile(rootDir: string): Promise<ContextProfile> {
  const projectInfo = await detectProjectInfo(rootDir);
  const { pkg } = await scanPackageJson(rootDir);

  return {
    name: pkg?.name || "unknown",
    version: pkg?.version || "0.0.0",
    language: projectInfo.languages.join(", "),
    framework: projectInfo.frameworks.join(", ") || "None detected",
    description: pkg?.description || "",
    rootDir,
    scannedAt: new Date().toISOString(),
    qualityScore: 0,
  };
}

export async function generateArchitectureMd(rootDir: string): Promise<string> {
  const projectInfo = await detectProjectInfo(rootDir);
  const layers = await detectLayers(rootDir);
  const entryPoints = await detectEntryPoints(rootDir);
  const { pkg } = await scanPackageJson(rootDir);

  let content = CONTEXT_FILE_HEADERS[CONTEXT_FILES.ARCHITECTURE];

  content += `## Project Overview\n\n`;
  content += `- **Name:** ${pkg?.name || "Unknown"}\n`;
  content += `- **Languages:** ${projectInfo.languages.join(", ")}\n`;
  content += `- **Frameworks:** ${projectInfo.frameworks.join(", ") || "None"}\n`;
  content += `- **Package Manager:** ${projectInfo.packageManager || "Unknown"}\n\n`;

  content += `## Entry Points\n\n`;
  for (const ep of entryPoints) {
    content += `- \`${ep}\`\n`;
  }
  content += "\n";

  content += `## Architecture Layers\n\n`;
  if (layers.length > 0) {
    for (const layer of layers) {
      content += `### ${layer.name} (\`${layer.path}\`)\n`;
      content += `${layer.description}\n\n`;
      if (layer.files.length > 0) {
        content += "Key files:\n";
        for (const f of layer.files.slice(0, 10)) {
          content += `- \`${f}\`\n`;
        }
        content += "\n";
      }
    }
  } else {
    content += "No distinct architectural layers detected. Consider organizing code into directories like `api/`, `services/`, `models/`.\n\n";
  }

  return content;
}

export async function generateConventionsMd(rootDir: string): Promise<string> {
  const conventions = await detectConventions(rootDir);

  let content = CONTEXT_FILE_HEADERS[CONTEXT_FILES.CONVENTIONS];

  if (conventions.length === 0) {
    content += "No conventions auto-detected. Add your project conventions here manually.\n\n";
    return content;
  }

  const grouped = new Map<string, typeof conventions>();
  for (const conv of conventions) {
    const group = grouped.get(conv.type) || [];
    group.push(conv);
    grouped.set(conv.type, group);
  }

  for (const [type, convs] of grouped) {
    content += `## ${type.charAt(0).toUpperCase() + type.slice(1)} Conventions\n\n`;
    for (const conv of convs) {
      content += `- ${conv.description}`;
      if (conv.examples.length > 0) {
        content += ` (e.g., \`${conv.examples[0]}\`)`;
      }
      content += "\n";
    }
    content += "\n";
  }

  return content;
}

export async function generateDependenciesMd(rootDir: string): Promise<string> {
  const { deps } = await scanPackageJson(rootDir);
  const categorized = categorizeDependencies(deps);
  const devTools = detectDevTools(deps);

  let content = CONTEXT_FILE_HEADERS[CONTEXT_FILES.DEPENDENCIES];

  if (Object.keys(deps).length === 0) {
    content += "No dependencies found or not a Node.js project.\n";
    return content;
  }

  if (categorized.core.length > 0) {
    content += "## Core Dependencies\n\n";
    for (const dep of categorized.core) {
      content += `- \`${dep}\`: ${deps[dep]}\n`;
    }
    content += "\n";
  }

  if (categorized.dev.length > 0) {
    content += "## Dev Dependencies\n\n";
    for (const dep of categorized.dev) {
      content += `- \`${dep}\`: ${deps[dep]}\n`;
    }
    content += "\n";
  }

  if (categorized.testing.length > 0) {
    content += "## Testing\n\n";
    for (const dep of categorized.testing) {
      content += `- \`${dep}\`: ${deps[dep]}\n`;
    }
    content += "\n";
  }

  if (categorized.build.length > 0) {
    content += "## Build Tools\n\n";
    for (const dep of categorized.build) {
      content += `- \`${dep}\`: ${deps[dep]}\n`;
    }
    content += "\n";
  }

  if (devTools.length > 0) {
    content += "## Development Tools\n\n";
    for (const tool of devTools) {
      content += `- ${tool}\n`;
    }
    content += "\n";
  }

  return content;
}

export async function generateKeyDecisionsMd(rootDir: string): Promise<string> {
  let content = CONTEXT_FILE_HEADERS[CONTEXT_FILES.KEY_DECISIONS];

  const adrDir = join(rootDir, "docs", "adr");
  if (await fileExists(adrDir)) {
    content += "## Architecture Decision Records\n\n";
    content += "This project has an ADR directory at `docs/adr/`. See individual ADR files for details.\n\n";
  }

  content += "## Technical Decisions\n\n";
  content += "<!-- Add key technical decisions here as you make them -->\n\n";
  content += "### Example Format\n\n";
  content += "- **Decision:** [What was decided]\n";
  content += "- **Context:** [Why it was needed]\n";
  content += "- **Consequences:** [What this means for the project]\n\n";

  return content;
}

export async function generateAllContext(rootDir: string): Promise<ContextProfile> {
  await initContextDir(rootDir);

  const contextDir = await getContextDir(rootDir);

  const profile = await generateProfile(rootDir);
  await writeFileContent(
    join(contextDir, CONTEXT_FILES.PROFILE),
    JSON.stringify(profile, null, 2),
  );

  const architecture = await generateArchitectureMd(rootDir);
  await writeFileContent(join(contextDir, CONTEXT_FILES.ARCHITECTURE), architecture);

  const conventions = await generateConventionsMd(rootDir);
  await writeFileContent(join(contextDir, CONTEXT_FILES.CONVENTIONS), conventions);

  const dependencies = await generateDependenciesMd(rootDir);
  await writeFileContent(join(contextDir, CONTEXT_FILES.DEPENDENCIES), dependencies);

  const decisions = await generateKeyDecisionsMd(rootDir);
  await writeFileContent(join(contextDir, CONTEXT_FILES.KEY_DECISIONS), decisions);

  profile.scannedAt = new Date().toISOString();
  return profile;
}

export async function readAllContext(rootDir: string): Promise<ContextFile[]> {
  const contextDir = await getContextDir(rootDir);
  const files: ContextFile[] = [];

  for (const name of Object.values(CONTEXT_FILES)) {
    const filePath = join(contextDir, name);
    if (await fileExists(filePath)) {
      const content = await readFileContent(filePath);
      files.push({
        name,
        path: filePath,
        content,
        lastModified: new Date().toISOString(),
      });
    }
  }

  return files;
}
