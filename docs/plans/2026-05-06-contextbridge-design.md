# ContextBridge — Design Document

**Date:** 2026-05-06
**Status:** Approved
**Target Audience:** AI/ML Engineers
**Project Type:** Open Source — MCP Server + VS Code Extension + CLI

---

## Problem

AI coding agents (Cline, Aider, Goose, Claude Code, Cursor, OpenCode) lack project context. They don't understand architecture, conventions, past decisions, or dependency relationships. Engineers manually copy-paste documentation, configs, and architectural notes into AI prompts. This is the #1 bottleneck in AI-assisted development.

## Solution

**ContextBridge** automatically builds and manages a project context profile stored in a `.context/` directory and exposes it to any AI coding agent via MCP, VS Code, or CLI.

## Core Concept: The `.context/` Directory

Every project gets a `.context/` directory (committed to git):

```
.context/
  profile.json          # Project metadata (language, framework, conventions)
  architecture.md       # Auto-generated architecture overview
  conventions.md        # Coding conventions extracted from codebase
  key-decisions.md      # ADRs and important decisions
  dependencies.md       # Dependency graph and key packages
  .contextignore        # Files/patterns to exclude from context
```

## Architecture

### Components

| Component | Tech | Purpose |
|---|---|---|
| **Core Scanner** | TypeScript | Analyzes codebase, generates `.context/` files |
| **MCP Server** | TypeScript + MCP SDK | Exposes context to any AI agent via Model Context Protocol |
| **VS Code Extension** | TypeScript + VS Code API | Visual dashboard for managing context |
| **CLI Tool** | TypeScript + Commander | `init`, `scan`, `serve`, `status`, `diff`, `prompt` |

### Data Flow

```
Codebase → Scanner (AST analysis, file walking, doc parsing) → .context/ files
                                                                      ↓
AI Agent ← MCP Server (reads .context/) ← VS Code / CLI (manages .context/)
```

## v1 Features

### Core Scanner
- Auto-scan project structure, package.json/requirements.txt, README, docs, and source code
- Convention detection: infers coding style, naming patterns from existing code
- Architecture mapping: identifies layers (API, DB, services, UI), entry points, key modules
- Dependency graph: maps package dependencies and internal module relationships
- `.contextignore` support for excluding files/patterns
- File watcher for real-time updates when codebase changes

### MCP Server
- Tools exposed:
  - `get_context` — returns full or filtered context profile
  - `search_context` — semantic search across context files
  - `update_context` — trigger a re-scan of the codebase
  - `get_diff` — return context changes since last scan
- Resources exposed: each `.context/` file as a readable MCP resource
- Compatible with any MCP client (Cline, Goose, Claude Code, Cursor, etc.)

### CLI Tool
- `contextbridge init` — bootstrap `.context/` for a project with interactive setup
- `contextbridge scan` — analyze codebase and generate/update context files
- `contextbridge serve` — run the MCP server (stdio transport)
- `contextbridge status` — show current context profile health and quality score
- `contextbridge diff` — show what changed in context since last scan
- `contextbridge prompt` — auto-generate optimized system prompt from context

### VS Code Extension
- Visual dashboard showing context profile overview
- Edit context files with smart templates
- Context quality score widget
- One-click re-index button
- File watcher integration

### Unique Features (Differentiators)

**Context Diff** — When the codebase changes, generates a focused summary of what changed in context. AI agents get "these 3 modules changed, this new dependency was added" instead of re-reading everything.

**Prompt Templates** — Auto-generates optimized system prompts based on context profile. Example: "You are working on a Next.js 14 project using App Router with Prisma ORM. Follow these conventions: ..."

**Context Quality Score** — Health metrics for context: completeness, freshness, usefulness. Suggests improvements like "Your architecture.md is missing API layer documentation."

## Technology Stack

- **Language:** TypeScript throughout
- **MCP SDK:** `@modelcontextprotocol/sdk`
- **CLI Framework:** Commander.js
- **VS Code:** Official VS Code Extension API
- **AST Parsing:** Tree-sitter or ts-morph (language-aware analysis)
- **File Watching:** chokidar
- **Build:** tsup (bundling), tsx (development)
- **Testing:** Vitest
- **Linting:** Biome or ESLint

## Monorepo Structure

```
contextbridge/
├── packages/
│   ├── core/              # Scanner engine, context generation, diff logic
│   ├── mcp-server/        # MCP server implementation
│   ├── cli/               # CLI tool
│   └── vscode/            # VS Code extension
├── docs/
├── package.json           # Root workspace config
└── tsconfig.json
```

## v2 Features (Deferred)

- **Team Context Sync** — Shared context profiles across teams with sync server
- **Context Compression** — Smart summarization within token limits
- **Multi-project context** — Context across monorepos and microservices
- **Plugin system** — Custom scanners for niche frameworks

## Success Metrics

- 500+ GitHub stars within 3 months
- Compatible with top 5 AI coding agents (Cline, Aider, Goose, Claude Code, Cursor)
- Context generation under 10 seconds for a typical mid-size project
- Active community contributions

## License

MIT
