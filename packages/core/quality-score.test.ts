import { describe, it, expect } from "vitest";
import { computeQualityReport } from "./src/quality/quality-score.js";
import type { ContextFile } from "./src/types.js";

describe("Quality Score", () => {
  it("returns 0 for empty context", () => {
    const report = computeQualityReport([]);
    expect(report.overallScore).toBe(0);
    expect(report.files.length).toBeGreaterThan(0);
  });

  it("scores a complete context higher than an empty one", () => {
    const emptyFiles: ContextFile[] = [
      {
        name: "architecture.md",
        path: "/test/.context/architecture.md",
        content: "# Architecture\n\nAuto-generated project architecture overview.\n",
        lastModified: new Date().toISOString(),
      },
    ];

    const fullFiles: ContextFile[] = [
      {
        name: "architecture.md",
        path: "/test/.context/architecture.md",
        content:
          "# Architecture\n\n## Project Overview\n\n- **Name:** test-project\n- **Languages:** TypeScript\n\n## Entry Points\n\n- src/index.ts\n\n## Architecture Layers\n\n### API\nHandles routing\n",
        lastModified: new Date().toISOString(),
      },
    ];

    const emptyReport = computeQualityReport(emptyFiles);
    const fullReport = computeQualityReport(fullFiles);

    expect(fullReport.overallScore).toBeGreaterThan(emptyReport.overallScore);
  });

  it("detects missing sections as issues", () => {
    const files: ContextFile[] = [
      {
        name: "architecture.md",
        path: "/test/.context/architecture.md",
        content: "# Architecture\n\nSome content without expected sections.\n",
        lastModified: new Date().toISOString(),
      },
    ];

    const report = computeQualityReport(files);
    const archFile = report.files.find((f) => f.file === "architecture.md");
    expect(archFile).toBeDefined();
    expect(archFile!.issues.length).toBeGreaterThan(0);
  });
});
