import { join, extname, relative } from "node:path";
import { fileExists, readFileContent, listSourceFiles } from "../utils/file-utils.js";

interface DirectoryStructure {
  name: string;
  type: "file" | "directory";
  children?: DirectoryStructure[];
}

interface DetectedLayer {
  name: string;
  path: string;
  description: string;
  files: string[];
}

const LAYER_PATTERNS: Record<string, { patterns: string[]; description: string }> = {
  API: { patterns: ["api/", "routes/", "controllers/", "endpoints/"], description: "API layer — handles HTTP requests and routing" },
  Services: { patterns: ["services/", "service/", "business/"], description: "Business logic and service layer" },
  Data: { patterns: ["models/", "db/", "database/", "repositories/", "prisma/", "drizzle/"], description: "Data access and database layer" },
  UI: { patterns: ["components/", "pages/", "views/", "screens/", "app/"], description: "User interface components and pages" },
  Config: { patterns: ["config/", "settings/", "env/"], description: "Configuration and environment settings" },
  Utils: { patterns: ["utils/", "helpers/", "lib/", "shared/"], description: "Shared utilities and helper functions" },
  Tests: { patterns: ["tests/", "test/", "__tests__/", "spec/"], description: "Test files and test utilities" },
  Types: { patterns: ["types/", "interfaces/", "schemas/"], description: "Type definitions and interfaces" },
};

export async function detectLayers(rootDir: string): Promise<DetectedLayer[]> {
  const layers: DetectedLayer[] = [];

  for (const [name, config] of Object.entries(LAYER_PATTERNS)) {
    for (const pattern of config.patterns) {
      const dirPath = join(rootDir, pattern);
      if (await fileExists(dirPath)) {
        const extensions = [".ts", ".tsx", ".js", ".jsx", ".py", ".go", ".rs"];
        const files = await listSourceFiles(rootDir, extensions);
        const layerFiles = files.filter((f) => f.startsWith(pattern)).slice(0, 20);

        layers.push({
          name,
          path: pattern,
          description: config.description,
          files: layerFiles,
        });
        break;
      }
    }
  }

  return layers;
}

export async function detectEntryPoints(rootDir: string): Promise<string[]> {
  const candidates = [
    "src/index.ts",
    "src/index.js",
    "src/main.ts",
    "src/main.js",
    "src/app.ts",
    "src/app.js",
    "index.ts",
    "index.js",
    "main.ts",
    "main.py",
    "main.go",
    "src/lib.rs",
    "cmd/main.go",
  ];

  const entryPoints: string[] = [];
  for (const candidate of candidates) {
    if (await fileExists(join(rootDir, candidate))) {
      entryPoints.push(candidate);
    }
  }
  return entryPoints;
}

export async function buildDirectoryTree(
  rootDir: string,
  maxDepth: number = 3,
  currentDepth: number = 0,
): Promise<DirectoryStructure> {
  const name = currentDepth === 0 ? "." : relative(rootDir, rootDir) || ".";

  if (currentDepth >= maxDepth) {
    return { name, type: "directory" };
  }

  return { name, type: "directory" };
}
