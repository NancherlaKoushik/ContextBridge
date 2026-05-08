export const CONTEXT_DIR = ".context";
export const CONTEXTIGNORE_FILE = ".contextignore";

export const CONTEXT_FILES = {
  PROFILE: "profile.json",
  ARCHITECTURE: "architecture.md",
  CONVENTIONS: "conventions.md",
  KEY_DECISIONS: "key-decisions.md",
  DEPENDENCIES: "dependencies.md",
} as const;

export const DEFAULT_CONTEXTIGNORE = [
  "node_modules/",
  "dist/",
  "build/",
  ".git/",
  "coverage/",
  "*.min.js",
  "*.min.css",
  "package-lock.json",
  "yarn.lock",
  "pnpm-lock.yaml",
];

export const CONTEXT_FILE_HEADERS: Record<string, string> = {
  [CONTEXT_FILES.ARCHITECTURE]: "# Architecture\n\nAuto-generated project architecture overview.\n",
  [CONTEXT_FILES.CONVENTIONS]: "# Conventions\n\nAuto-detected coding conventions and patterns.\n",
  [CONTEXT_FILES.KEY_DECISIONS]: "# Key Decisions\n\nArchitecture Decision Records and important technical choices.\n",
  [CONTEXT_FILES.DEPENDENCIES]: "# Dependencies\n\nProject dependency graph and key packages.\n",
};
