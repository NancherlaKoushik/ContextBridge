import { join } from "node:path";
import type { ProjectInfo } from "../types.js";
import { fileExists, readFileContent } from "../utils/file-utils.js";

interface PackageJson {
  name?: string;
  version?: string;
  description?: string;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  scripts?: Record<string, string>;
  main?: string;
}

export async function scanPackageJson(
  rootDir: string,
): Promise<{ pkg: PackageJson | null; deps: Record<string, string> }> {
  const path = join(rootDir, "package.json");
  if (!(await fileExists(path))) return { pkg: null, deps: {} };

  const pkg: PackageJson = JSON.parse(await readFileContent(path));
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  return { pkg, deps };
}

export function detectDevTools(deps: Record<string, string>): string[] {
  const tools: string[] = [];
  if (deps.vitest || deps.jest) tools.push("Unit Testing");
  if (deps.playwright || deps.cypress) tools.push("E2E Testing");
  if (deps.eslint || deps["@biomejs/biome"]) tools.push("Linting");
  if (deps.prettier) tools.push("Formatting");
  if (deps.turbo || deps["@nrwl/nx"]) tools.push("Monorepo");
  if (deps.docker || deps["docker-compose"]) tools.push("Docker");
  if (deps.husky) tools.push("Git Hooks");
  return tools;
}

export function detectLanguageFeatures(scripts: Record<string, string>): string[] {
  const features: string[] = [];
  if (scripts.build?.includes("tsup") || scripts.build?.includes("tsc")) features.push("TypeScript compilation");
  if (scripts.build?.includes("next")) features.push("Next.js build");
  if (scripts.test) features.push("Test suite");
  if (scripts.lint) features.push("Linting");
  return features;
}

export function categorizeDependencies(deps: Record<string, string>): {
  core: string[];
  dev: string[];
  testing: string[];
  build: string[];
} {
  const core: string[] = [];
  const dev: string[] = [];
  const testing: string[] = [];
  const build: string[] = [];

  const testPatterns = [/test/, /vitest/, /jest/, /mocha/, /chai/, /playwright/, /cypress/];
  const buildPatterns = [/webpack/, /vite/, /rollup/, /esbuild/, /tsup/, /turbo/, /nx/];
  const devPatterns = [/eslint/, /prettier/, /biome/, /husky/, /lint/, /types/];

  for (const dep of Object.keys(deps)) {
    if (testPatterns.some((p) => p.test(dep))) testing.push(dep);
    else if (buildPatterns.some((p) => p.test(dep))) build.push(dep);
    else if (devPatterns.some((p) => p.test(dep))) dev.push(dep);
    else core.push(dep);
  }

  return { core, dev, testing, build };
}
