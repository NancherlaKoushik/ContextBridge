#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import {
  generateAllContext,
  readAllContext,
  computeDiff,
  loadPreviousContext,
  generateDiffSummary,
  computeQualityReport,
  generateSystemPrompt,
  generateCompactPrompt,
  contextExists,
  CONTEXT_FILES,
} from "@contextbridge/core";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const server = new McpServer({
  name: "ContextBridge",
  version: "0.1.0",
});

function getRootDir(): string {
  return process.env.CONTEXTBRIDGE_ROOT || process.cwd();
}

server.tool("get_context", "Get the full project context profile for AI-assisted coding", {}, async () => {
  const rootDir = getRootDir();

  if (!(await contextExists(rootDir))) {
    return {
      content: [
        {
          type: "text" as const,
          text: "No .context/ directory found. Ask the user to run `contextbridge scan` first, or run `contextbridge init` to bootstrap.",
        },
      ],
    };
  }

  const files = await readAllContext(rootDir);
  const parts = files.map((f) => `=== ${f.name} ===\n${f.content}`).join("\n\n");

  return {
    content: [{ type: "text" as const, text: parts }],
  };
});

server.tool(
  "search_context",
  "Search across context files for specific information",
  { query: z.string().describe("Search query to find in context files") },
  async ({ query }) => {
    const rootDir = getRootDir();
    const files = await readAllContext(rootDir);
    const queryLower = query.toLowerCase();

    const results = files
      .map((f) => {
        const lines = f.content.split("\n");
        const matches = lines.filter((l) => l.toLowerCase().includes(queryLower));
        return { file: f.name, matches };
      })
      .filter((r) => r.matches.length > 0);

    if (results.length === 0) {
      return {
        content: [{ type: "text" as const, text: `No results found for "${query}" in context files.` }],
      };
    }

    const output = results
      .map((r) => `**${r.file}:**\n${r.matches.map((m) => `  ${m.trim()}`).join("\n")}`)
      .join("\n\n");

    return { content: [{ type: "text" as const, text: output }] };
  },
);

server.tool("update_context", "Re-scan the codebase and update the .context/ directory", {}, async () => {
  const rootDir = getRootDir();
  const previousFiles = await loadPreviousContext(rootDir);
  const profile = await generateAllContext(rootDir);
  const diffs = await computeDiff(rootDir, previousFiles);

  let message = `Context updated successfully. Quality score: ${profile.qualityScore}/100\n\n`;
  if (diffs.length > 0) {
    message += await generateDiffSummary(diffs);
  } else {
    message += "No changes detected.";
  }

  return { content: [{ type: "text" as const, text: message }] };
});

server.tool("get_diff", "Get changes in context since the last scan", {}, async () => {
  const rootDir = getRootDir();
  const previousFiles = await loadPreviousContext(rootDir);
  await generateAllContext(rootDir);
  const diffs = await computeDiff(rootDir, previousFiles);
  const summary = await generateDiffSummary(diffs);
  return { content: [{ type: "text" as const, text: summary }] };
});

server.tool(
  "get_quality",
  "Get the context quality score and improvement suggestions",
  {},
  async () => {
    const rootDir = getRootDir();
    const files = await readAllContext(rootDir);
    const report = computeQualityReport(files);

    let output = `## Context Quality Score: ${report.overallScore}/100\n\n`;

    for (const file of report.files) {
      const bar = "█".repeat(Math.round(file.score / 10)) + "░".repeat(10 - Math.round(file.score / 10));
      output += `${bar} ${file.file} (${file.score}/100)\n`;
      for (const issue of file.issues) {
        output += `  ⚠ ${issue}\n`;
      }
    }

    output += "\n## Suggestions\n\n";
    for (const suggestion of report.suggestions) {
      output += `- ${suggestion}\n`;
    }

    return { content: [{ type: "text" as const, text: output }] };
  },
);

server.tool(
  "get_prompt",
  "Generate an optimized system prompt from the project context",
  {
    compact: z
      .boolean()
      .optional()
      .describe("Generate a compact version of the prompt (under 2000 tokens)"),
  },
  async ({ compact }) => {
    const rootDir = getRootDir();
    const files = await readAllContext(rootDir);
    const { generateProfile } = await import("@contextbridge/core");
    const profile = await generateProfile(rootDir);

    const template = compact
      ? generateCompactPrompt(profile, files)
      : generateSystemPrompt(profile, files);

    return {
      content: [
        {
          type: "text" as const,
          text: template.content,
        },
      ],
    };
  },
);

for (const name of Object.values(CONTEXT_FILES)) {
  server.resource(
    `context://${name}`,
    `context://${name}`,
    { description: `Context file: ${name}` },
    async (uri) => {
      const rootDir = getRootDir();
      try {
        const content = await readFile(join(rootDir, ".context", name), "utf-8");
        return { contents: [{ uri: uri.href, text: content }] };
      } catch {
        return { contents: [{ uri: uri.href, text: `File ${name} not found.` }] };
      }
    },
  );
}

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch(console.error);
