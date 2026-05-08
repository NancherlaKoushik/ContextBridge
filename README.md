<div align="center">

# ContextBridge

**Auto-generated project context for AI coding agents**

[![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue.svg)](https://www.typescriptlang.org/)
[![MCP Compatible](https://img.shields.io/badge/MCP-Compatible-green.svg)](https://modelcontextprotocol.io/)

[Features](#features) · [Quick Start](#quick-start) · [Usage](#usage) · [Architecture](#architecture) · [Contributing](#contributing)

</div>

---

## The Problem

AI coding agents (Cline, Aider, Goose, Claude Code, Cursor, OpenCode) lack project context. They don't understand your architecture, conventions, past decisions, or dependency relationships. You manually copy-paste docs and configs into prompts every time.

## The Solution

ContextBridge automatically builds and manages a **`.context/` directory** for your project and exposes it to any AI coding agent via **MCP**, **VS Code**, or **CLI**.

```
.context/
  profile.json          # Project metadata
  architecture.md       # Auto-generated architecture overview
  conventions.md        # Detected coding conventions
  key-decisions.md      # ADRs and technical decisions
  dependencies.md       # Dependency graph
  .contextignore        # Exclude patterns
```

## Features

- **Auto-scan** — Analyzes project structure, package.json, README, docs, and source code
- **Convention detection** — Infers coding style, naming patterns, and tooling from existing code
- **Architecture mapping** — Identifies layers (API, services, data, UI), entry points, key modules
- **MCP Server** — Works with any MCP-compatible AI agent (Cline, Goose, Claude Code, Cursor, etc.)
- **Context Diff** — Detects what changed and feeds focused updates to AI agents
- **Quality Score** — Health metrics for your context profile with improvement suggestions
- **Prompt Templates** — Auto-generates optimized system prompts from context
- **Git-friendly** — Text-based, diffable, meant to be committed

## Quick Start

### Install

```bash
npm install -g @contextbridge/cli
```

### Scan Your Project

```bash
cd your-project
contextbridge init
contextbridge scan
```

This creates a `.context/` directory with auto-generated context files.

### Connect to Your AI Agent

#### Option 1: MCP Server (recommended)

Add to your MCP client config (e.g., `.cursor/mcp.json`, Cline settings):

```json
{
  "mcpServers": {
    "contextbridge": {
      "command": "npx",
      "args": ["-y", "@contextbridge/mcp-server"]
    }
  }
}
```

#### Option 2: CLI

```bash
# Get full context
contextbridge scan

# Check quality score
contextbridge status

# Generate a system prompt
contextbridge prompt

# Generate a compact prompt (under 2000 tokens)
contextbridge prompt --compact

# See what changed since last scan
contextbridge diff

# Write prompt to file
contextbridge prompt -o .context/system-prompt.md
```

#### Option 3: VS Code Extension

Install the ContextBridge extension from the marketplace. It adds:
- `ContextBridge: Scan Project` — Generate context
- `ContextBridge: Show Status` — Quality score dashboard
- `ContextBridge: Generate Prompt` — Open system prompt in editor

## Usage

### CLI Commands

| Command | Description |
|---|---|
| `contextbridge init` | Bootstrap `.context/` directory |
| `contextbridge scan` | Analyze codebase and generate context files |
| `contextbridge status` | Show quality score and suggestions |
| `contextbridge diff` | Show context changes since last scan |
| `contextbridge prompt` | Generate optimized system prompt |
| `contextbridge serve` | Run the MCP server |

### MCP Tools

When connected via MCP, AI agents can use these tools:

| Tool | Description |
|---|---|
| `get_context` | Get the full project context profile |
| `search_context` | Search across context files |
| `update_context` | Re-scan and update context |
| `get_diff` | Get context changes since last scan |
| `get_quality` | Get quality score and improvement suggestions |
| `get_prompt` | Generate an optimized system prompt |

### MCP Resources

Each `.context/` file is exposed as a readable MCP resource:
- `context://profile.json`
- `context://architecture.md`
- `context://conventions.md`
- `context://key-decisions.md`
- `context://dependencies.md`

## Architecture

```
ContextBridge
├── packages/core/          # Scanner engine, context generation, diff, quality, prompts
├── packages/mcp-server/    # MCP server (stdio transport)
├── packages/cli/           # CLI tool (Commander.js)
└── packages/vscode/        # VS Code extension
```

### Data Flow

```
Codebase → Scanner (AST analysis, file walking) → .context/ files
                                                       ↓
AI Agent ← MCP Server (reads .context/) ← VS Code / CLI (manages .context/)
```

## Development

```bash
# Install dependencies
npm install

# Build all packages
npm run build

# Run tests
npm test

# Run CLI in dev mode
npx tsx packages/cli/src/index.ts scan

# Run MCP server in dev mode
npx tsx packages/mcp-server/src/index.ts
```

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## Roadmap

- [ ] Tree-sitter based AST analysis for deeper convention detection
- [ ] Team Context Sync — shared context profiles across teams
- [ ] Context Compression — smart summarization within token limits
- [ ] Multi-project context — monorepo and microservice support
- [ ] Plugin system — custom scanners for niche frameworks
- [ ] More language support (Python, Go, Rust convention detection)

## License

[MIT](LICENSE)
