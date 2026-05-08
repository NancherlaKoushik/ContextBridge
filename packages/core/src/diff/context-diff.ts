import { join } from "node:path";
import type { ContextDiff, ContextFile } from "../types.js";
import { CONTEXT_FILES } from "../constants.js";
import { fileExists, readFileContent, getContextDir } from "../utils/file-utils.js";

export async function computeDiff(
  rootDir: string,
  previousFiles: Map<string, string>,
): Promise<ContextDiff[]> {
  const { readAllContext } = await import("../context/generator.js");
  const currentFiles = await readAllContext(rootDir);
  const diffs: ContextDiff[] = [];

  for (const current of currentFiles) {
    const previous = previousFiles.get(current.name);

    if (!previous) {
      diffs.push({
        file: current.name,
        type: "added",
        summary: `New context file: ${current.name}`,
        changes: [summarizeContent(current.content)],
      });
      continue;
    }

    if (previous !== current.content) {
      const changes = computeLineChanges(previous, current.content);
      diffs.push({
        file: current.name,
        type: "modified",
        summary: `Updated: ${current.name} (${changes.length} changes)`,
        changes,
      });
    }
  }

  for (const [name] of previousFiles) {
    const exists = currentFiles.some((f) => f.name === name);
    if (!exists) {
      diffs.push({
        file: name,
        type: "removed",
        summary: `Removed context file: ${name}`,
        changes: [],
      });
    }
  }

  return diffs;
}

function computeLineChanges(oldContent: string, newContent: string): string[] {
  const oldLines = oldContent.split("\n");
  const newLines = newContent.split("\n");
  const changes: string[] = [];

  const maxLen = Math.max(oldLines.length, newLines.length);
  for (let i = 0; i < maxLen; i++) {
    if (oldLines[i] !== newLines[i]) {
      if (newLines[i] && !oldLines[i]) {
        changes.push(`+ ${newLines[i].trim()}`);
      } else if (!newLines[i] && oldLines[i]) {
        changes.push(`- ${oldLines[i].trim()}`);
      } else {
        changes.push(`~ ${newLines[i]?.trim() || ""}`);
      }
    }
  }

  return changes.slice(0, 50);
}

function summarizeContent(content: string): string {
  const lines = content.split("\n").filter((l) => l.trim());
  return `${lines.length} lines of context`;
}

export async function loadPreviousContext(rootDir: string): Promise<Map<string, string>> {
  const contextDir = await getContextDir(rootDir);
  const files = new Map<string, string>();

  for (const name of Object.values(CONTEXT_FILES)) {
    const filePath = join(contextDir, name);
    if (await fileExists(filePath)) {
      files.set(name, await readFileContent(filePath));
    }
  }

  return files;
}

export async function generateDiffSummary(diffs: ContextDiff[]): Promise<string> {
  if (diffs.length === 0) {
    return "No context changes detected.";
  }

  let summary = `## Context Changes (${diffs.length} file(s) changed)\n\n`;

  for (const diff of diffs) {
    const icon = diff.type === "added" ? "+" : diff.type === "removed" ? "-" : "~";
    summary += `${icon} **${diff.file}**: ${diff.summary}\n`;

    if (diff.changes.length > 0) {
      const preview = diff.changes.slice(0, 10);
      for (const change of preview) {
        summary += `  ${change}\n`;
      }
      if (diff.changes.length > 10) {
        summary += `  ... and ${diff.changes.length - 10} more changes\n`;
      }
    }
    summary += "\n";
  }

  return summary;
}
