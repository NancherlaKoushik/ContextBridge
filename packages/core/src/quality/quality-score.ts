import type { QualityReport, ContextFile } from "../types.js";
import { CONTEXT_FILES } from "../constants.js";

interface FileQualityCheck {
  file: string;
  score: number;
  issues: string[];
}

const EXPECTED_SECTIONS: Record<string, string[]> = {
  [CONTEXT_FILES.ARCHITECTURE]: ["## Project Overview", "## Entry Points", "## Architecture Layers"],
  [CONTEXT_FILES.CONVENTIONS]: ["##"],
  [CONTEXT_FILES.DEPENDENCIES]: ["##"],
  [CONTEXT_FILES.KEY_DECISIONS]: ["##"],
};

export function computeQualityReport(files: ContextFile[]): QualityReport {
  const fileChecks: FileQualityCheck[] = [];
  const suggestions: string[] = [];
  let totalScore = 0;

  const filesByName = new Map(files.map((f) => [f.name, f]));

  for (const name of Object.values(CONTEXT_FILES)) {
    const file = filesByName.get(name);

    if (!file) {
      fileChecks.push({
        file: name,
        score: 0,
        issues: ["File is missing"],
      });
      suggestions.push(`Run \`contextbridge scan\` to generate ${name}`);
      continue;
    }

    const check = checkFileQuality(name, file.content);
    fileChecks.push(check);
    suggestions.push(...check.issues);
  }

  const existingFiles = fileChecks.filter((c) => c.score > 0);
  if (existingFiles.length > 0) {
    totalScore = Math.round(
      existingFiles.reduce((sum, c) => sum + c.score, 0) / existingFiles.length,
    );
  }

  if (totalScore < 50) {
    suggestions.push("Context profile is incomplete. Run a full scan to improve quality.");
  }

  if (totalScore >= 50 && totalScore < 80) {
    suggestions.push("Context is partial. Consider adding manual entries for key decisions and conventions.");
  }

  return {
    overallScore: totalScore,
    files: fileChecks,
    suggestions: [...new Set(suggestions)],
  };
}

function checkFileQuality(name: string, content: string): FileQualityCheck {
  const issues: string[] = [];
  let score = 0;

  const lines = content.split("\n").filter((l) => l.trim() && !l.trim().startsWith("<!--"));
  const nonHeaderLines = lines.filter((l) => !l.startsWith("#") && !l.startsWith("Auto-"));

  if (nonHeaderLines.length === 0) {
    issues.push(`${name} has no meaningful content beyond headers`);
    return { file: name, score: 10, issues };
  }

  score += 30;

  const expected = EXPECTED_SECTIONS[name] || [];
  const foundSections = expected.filter((section) => content.includes(section));
  if (expected.length > 0) {
    const sectionScore = (foundSections.length / expected.length) * 40;
    score += Math.round(sectionScore);

    const missingSections = expected.filter((s) => !content.includes(s));
    for (const section of missingSections) {
      issues.push(`${name} is missing section: ${section}`);
    }
  } else {
    score += 30;
  }

  if (nonHeaderLines.length > 5) {
    score += 20;
  } else {
    issues.push(`${name} could use more detail (${nonHeaderLines.length} content lines)`);
    score += Math.round((nonHeaderLines.length / 5) * 20);
  }

  const hasManualContent = nonHeaderLines.some(
    (l) => !l.startsWith("-") && !l.startsWith("|") && l.length > 20,
  );
  if (hasManualContent) {
    score += 10;
  }

  return {
    file: name,
    score: Math.min(score, 100),
    issues,
  };
}
