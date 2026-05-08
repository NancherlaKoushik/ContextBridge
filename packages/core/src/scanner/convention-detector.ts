import { extname, basename } from "node:path";
import { fileExists, readFileContent, listSourceFiles } from "../utils/file-utils.js";

interface Convention {
  type: "naming" | "pattern" | "style" | "structure";
  description: string;
  examples: string[];
  confidence: number;
}

export async function detectConventions(rootDir: string): Promise<Convention[]> {
  const conventions: Convention[] = [];

  const extensions = [".ts", ".tsx", ".js", ".jsx"];
  const files = await listSourceFiles(rootDir, extensions);
  const sampleFiles = files.slice(0, 50);

  conventions.push(...(await detectNamingConventions(sampleFiles)));
  conventions.push(...(await detectStyleConventions(rootDir)));
  conventions.push(...(await detectPatternConventions(sampleFiles, rootDir)));

  return conventions.sort((a, b) => b.confidence - a.confidence);
}

async function detectNamingConventions(files: string[]): Promise<Convention[]> {
  const conventions: Convention[] = [];

  const componentFiles = files.filter((f) => {
    const base = basename(f);
    return base[0] === base[0].toUpperCase() && (f.endsWith(".tsx") || f.endsWith(".jsx"));
  });

  if (componentFiles.length > 0) {
    conventions.push({
      type: "naming",
      description: "React components use PascalCase naming",
      examples: componentFiles.slice(0, 5).map((f) => basename(f)),
      confidence: Math.min(componentFiles.length / 5, 1),
    });
  }

  const kebabFiles = files.filter((f) => {
    const base = basename(f, extname(f));
    return base.includes("-") && base === base.toLowerCase();
  });

  if (kebabFiles.length > files.length * 0.3) {
    conventions.push({
      type: "naming",
      description: "Files use kebab-case naming",
      examples: kebabFiles.slice(0, 5).map((f) => basename(f)),
      confidence: Math.min(kebabFiles.length / files.length, 1),
    });
  }

  const camelFiles = files.filter((f) => {
    const base = basename(f, extname(f));
    return base[0] === base[0].toLowerCase() && !base.includes("-");
  });

  if (camelFiles.length > files.length * 0.3) {
    conventions.push({
      type: "naming",
      description: "Files use camelCase naming",
      examples: camelFiles.slice(0, 5).map((f) => basename(f)),
      confidence: Math.min(camelFiles.length / files.length, 1),
    });
  }

  return conventions;
}

async function detectStyleConventions(rootDir: string): Promise<Convention[]> {
  const conventions: Convention[] = [];

  if (await fileExists(`${rootDir}/biome.json`)) {
    conventions.push({
      type: "style",
      description: "Uses Biome for linting and formatting",
      examples: ["biome.json"],
      confidence: 1,
    });
  }

  if (await fileExists(`${rootDir}/.eslintrc.json`) || (await fileExists(`${rootDir}/eslint.config.js`))) {
    conventions.push({
      type: "style",
      description: "Uses ESLint for code quality",
      examples: [".eslintrc.json"],
      confidence: 1,
    });
  }

  if (await fileExists(`${rootDir}/.prettierrc`)) {
    conventions.push({
      type: "style",
      description: "Uses Prettier for code formatting",
      examples: [".prettierrc"],
      confidence: 1,
    });
  }

  return conventions;
}

async function detectPatternConventions(files: string[], rootDir: string): Promise<Convention[]> {
  const conventions: Convention[] = [];

  const hasBarrelExports = files.filter((f) => basename(f) === "index.ts" || basename(f) === "index.js");
  if (hasBarrelExports.length > 3) {
    conventions.push({
      type: "pattern",
      description: "Uses barrel exports (index.ts/js files for re-exports)",
      examples: hasBarrelExports.slice(0, 5).map((f) => f),
      confidence: Math.min(hasBarrelExports.length / 10, 1),
    });
  }

  return conventions;
}
