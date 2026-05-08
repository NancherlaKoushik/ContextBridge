import { readFile, writeFile, mkdir, access, readdir, stat } from "node:fs/promises";
import { join, relative, extname, basename } from "node:path";
import fg from "fast-glob";
import type { ProjectInfo } from "../types.js";
import { CONTEXT_DIR, CONTEXTIGNORE_FILE, DEFAULT_CONTEXTIGNORE } from "../constants.js";

export async function fileExists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

export async function ensureDir(path: string): Promise<void> {
  await mkdir(path, { recursive: true });
}

export async function readFileContent(path: string): Promise<string> {
  return readFile(path, "utf-8");
}

export async function writeFileContent(path: string, content: string): Promise<void> {
  await writeFile(path, content, "utf-8");
}

export async function getContextDir(rootDir: string): Promise<string> {
  return join(rootDir, CONTEXT_DIR);
}

export async function contextExists(rootDir: string): Promise<boolean> {
  return fileExists(join(rootDir, CONTEXT_DIR));
}

export async function loadContextignore(rootDir: string): Promise<string[]> {
  const filePath = join(rootDir, CONTEXT_DIR, CONTEXTIGNORE_FILE);
  if (!(await fileExists(filePath))) {
    return DEFAULT_CONTEXTIGNORE;
  }
  const content = await readFileContent(filePath);
  return content
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#"));
}

export async function listSourceFiles(
  rootDir: string,
  extensions: string[],
): Promise<string[]> {
  const ignorePatterns = await loadContextignore(rootDir);
  const patterns = extensions.map((ext) => `**/*${ext}`);
  return fg(patterns, {
    cwd: rootDir,
    ignore: ignorePatterns,
    absolute: false,
    onlyFiles: true,
  });
}

export async function detectProjectInfo(rootDir: string): Promise<ProjectInfo> {
  const languages: string[] = [];
  const frameworks: string[] = [];
  let packageManager: string | null = null;
  const entryPoints: string[] = [];

  const hasGit = await fileExists(join(rootDir, ".git"));

  const packageJsonPath = join(rootDir, "package.json");
  if (await fileExists(packageJsonPath)) {
    languages.push("TypeScript", "JavaScript");
    const pkg = JSON.parse(await readFileContent(packageJsonPath));

    const deps = { ...pkg.dependencies, ...pkg.devDependencies };
    if (deps.react) frameworks.push("React");
    if (deps.next) frameworks.push("Next.js");
    if (deps.express) frameworks.push("Express");
    if (deps.fastify) frameworks.push("Fastify");
    if (deps.nestjs || deps["@nestjs/core"]) frameworks.push("NestJS");
    if (deps.vue) frameworks.push("Vue");
    if (deps.svelte) frameworks.push("Svelte");
    if (deps["@angular/core"]) frameworks.push("Angular");
    if (deps.prisma) frameworks.push("Prisma");
    if (deps.tailwindcss) frameworks.push("Tailwind CSS");

    if (pkg.main) entryPoints.push(pkg.main);
    if (pkg.bin) entryPoints.push(...Object.values(pkg.bin as Record<string, string>));

    if (await fileExists(join(rootDir, "pnpm-lock.yaml"))) packageManager = "pnpm";
    else if (await fileExists(join(rootDir, "yarn.lock"))) packageManager = "yarn";
    else packageManager = "npm";
  }

  const requirementsPath = join(rootDir, "requirements.txt");
  const pyprojectPath = join(rootDir, "pyproject.toml");
  if ((await fileExists(requirementsPath)) || (await fileExists(pyprojectPath))) {
    languages.push("Python");
    packageManager = await fileExists(join(rootDir, "poetry.lock")) ? "poetry" : "pip";
  }

  const cargoPath = join(rootDir, "Cargo.toml");
  if (await fileExists(cargoPath)) {
    languages.push("Rust");
    packageManager = "cargo";
  }

  const goModPath = join(rootDir, "go.mod");
  if (await fileExists(goModPath)) {
    languages.push("Go");
    packageManager = "go modules";
  }

  if (languages.length === 0) languages.push("Unknown");

  return { rootDir, languages, frameworks, packageManager, hasGit, entryPoints };
}
