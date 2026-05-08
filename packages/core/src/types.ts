export interface ContextProfile {
  name: string;
  version: string;
  language: string;
  framework: string;
  description: string;
  rootDir: string;
  scannedAt: string;
  qualityScore: number;
}

export interface ContextFile {
  name: string;
  path: string;
  content: string;
  lastModified: string;
}

export interface ContextDiff {
  file: string;
  type: "added" | "modified" | "removed";
  summary: string;
  changes: string[];
}

export interface QualityReport {
  overallScore: number;
  files: {
    file: string;
    score: number;
    issues: string[];
  }[];
  suggestions: string[];
}

export interface ProjectInfo {
  rootDir: string;
  languages: string[];
  frameworks: string[];
  packageManager: string | null;
  hasGit: boolean;
  entryPoints: string[];
}
