import type { ContextFile, ContextProfile } from "../types.js";

export interface PromptTemplate {
  name: string;
  content: string;
  tokenEstimate: number;
}

export function generateSystemPrompt(
  profile: ContextProfile,
  contextFiles: ContextFile[],
): PromptTemplate {
  let prompt = `# Project Context: ${profile.name}\n\n`;

  prompt += `You are working on **${profile.name}** — ${profile.description || "a software project"}.\n\n`;

  prompt += `## Tech Stack\n`;
  prompt += `- **Language:** ${profile.language}\n`;
  prompt += `- **Framework:** ${profile.framework}\n\n`;

  for (const file of contextFiles) {
    if (file.name === "profile.json") continue;

    const cleanName = file.name.replace(".md", "").replace(".json", "");
    const displayName = cleanName
      .split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");

    prompt += `## ${displayName}\n\n`;

    const contentLines = file.content
      .split("\n")
      .filter((line) => line.trim() && !line.trim().startsWith("Auto-generated"))
      .filter((line) => !line.trim().startsWith("<!--"));

    if (contentLines.length > 0) {
      prompt += contentLines.join("\n");
      prompt += "\n\n";
    }
  }

  prompt += `## Instructions\n`;
  prompt += `Follow the conventions and architecture described above when generating or modifying code.\n`;
  prompt += `Respect the existing patterns and coding style. When in doubt, follow what already exists.\n`;

  const tokenEstimate = Math.round(prompt.length / 4);

  return {
    name: `${profile.name}-system-prompt`,
    content: prompt,
    tokenEstimate,
  };
}

export function generateCompactPrompt(
  profile: ContextProfile,
  contextFiles: ContextFile[],
  maxTokens: number = 2000,
): PromptTemplate {
  const fullPrompt = generateSystemPrompt(profile, contextFiles);

  if (fullPrompt.tokenEstimate <= maxTokens) {
    return fullPrompt;
  }

  let prompt = `Project: ${profile.name} (${profile.language}, ${profile.framework})\n`;
  prompt += `${profile.description}\n\n`;

  const maxChars = maxTokens * 4;
  let remaining = maxChars - prompt.length;

  const priorityOrder = ["conventions.md", "architecture.md", "dependencies.md", "key-decisions.md"];
  const sortedFiles = [...contextFiles].sort(
    (a, b) => priorityOrder.indexOf(a.name) - priorityOrder.indexOf(b.name),
  );

  for (const file of sortedFiles) {
    if (file.name === "profile.json") continue;

    const summary = summarizeFile(file);
    if (summary.length < remaining) {
      prompt += summary + "\n\n";
      remaining -= summary.length;
    } else {
      const truncated = summary.slice(0, remaining - 20);
      prompt += truncated + "\n[...truncated]\n\n";
      break;
    }
  }

  return {
    name: `${profile.name}-compact-prompt`,
    content: prompt,
    tokenEstimate: Math.round(prompt.length / 4),
  };
}

function summarizeFile(file: ContextFile): string {
  const lines = file.content
    .split("\n")
    .filter((l) => l.trim() && !l.trim().startsWith("#") && !l.trim().startsWith("Auto-"))
    .filter((l) => !l.trim().startsWith("<!--"));

  const cleanName = file.name.replace(".md", "").replace(".json", "");
  const displayName = cleanName
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");

  return `**${displayName}:**\n${lines.slice(0, 20).join("\n")}`;
}
