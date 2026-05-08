#!/usr/bin/env node

import { Command } from "commander";
import chalk from "chalk";
import ora from "ora";
import {
  generateAllContext,
  generateProfile,
  readAllContext,
  contextExists,
  computeDiff,
  loadPreviousContext,
  generateDiffSummary,
  computeQualityReport,
  generateSystemPrompt,
  generateCompactPrompt,
  CONTEXT_DIR,
} from "@contextbridge/core";
import { writeFileSync } from "node:fs";

const program = new Command();

program
  .name("contextbridge")
  .description("Auto-generated project context for AI coding agents")
  .version("0.1.0");

program
  .command("init")
  .description("Bootstrap .context/ directory for the current project")
  .option("-r, --root <dir>", "Project root directory", process.cwd())
  .action(async (options) => {
    const spinner = ora("Initializing .context/ directory...").start();

    try {
      const { initContextDir } = await import("@contextbridge/core");
      await initContextDir(options.root);
      spinner.succeed(chalk.green(`Initialized ${CONTEXT_DIR}/ in ${options.root}`));
      console.log(chalk.gray(`Run ${chalk.white("contextbridge scan")} to generate context files.`));
    } catch (error) {
      spinner.fail(chalk.red("Failed to initialize context directory"));
      console.error(error);
    }
  });

program
  .command("scan")
  .description("Analyze codebase and generate/update context files")
  .option("-r, --root <dir>", "Project root directory", process.cwd())
  .action(async (options) => {
    const rootDir = options.root;
    const spinner = ora("Scanning project...").start();

    try {
      const previousFiles = await loadPreviousContext(rootDir);

      spinner.text = "Analyzing project structure...";
      const profile = await generateAllContext(rootDir);

      const diffs = await computeDiff(rootDir, previousFiles);
      const diffSummary = await generateDiffSummary(diffs);

      spinner.succeed(chalk.green(`Context generated for ${chalk.bold(profile.name)}`));

      console.log(chalk.gray(`\n  Language:   ${profile.language}`));
      console.log(chalk.gray(`  Framework:  ${profile.framework}`));
      console.log(chalk.gray(`  Scanned at: ${new Date().toLocaleString()}`));

      if (diffs.length > 0) {
        console.log(chalk.cyan(`\n${diffSummary}`));
      }
    } catch (error) {
      spinner.fail(chalk.red("Scan failed"));
      console.error(error);
    }
  });

program
  .command("status")
  .description("Show current context profile health and quality score")
  .option("-r, --root <dir>", "Project root directory", process.cwd())
  .action(async (options) => {
    const rootDir = options.root;

    if (!(await contextExists(rootDir))) {
      console.log(chalk.yellow(`No .context/ directory found. Run ${chalk.white("contextbridge init")} first.`));
      return;
    }

    const spinner = ora("Checking context quality...").start();

    try {
      const files = await readAllContext(rootDir);
      const profile = await generateProfile(rootDir);
      const report = computeQualityReport(files);

      spinner.stop();

      console.log(chalk.bold(`\n  ${profile.name} — Context Quality Report\n`));

      const scoreColor = report.overallScore >= 80 ? chalk.green : report.overallScore >= 50 ? chalk.yellow : chalk.red;
      console.log(`  Overall Score: ${scoreColor.bold(`${report.overallScore}/100`)}\n`);

      for (const file of report.files) {
        const bar = "█".repeat(Math.round(file.score / 10)) + "░".repeat(10 - Math.round(file.score / 10));
        const color = file.score >= 80 ? chalk.green : file.score >= 50 ? chalk.yellow : chalk.red;
        console.log(`  ${color(bar)} ${chalk.white(file.file)} (${file.score}/100)`);

        for (const issue of file.issues) {
          console.log(chalk.gray(`    ⚠ ${issue}`));
        }
      }

      if (report.suggestions.length > 0) {
        console.log(chalk.cyan(`\n  Suggestions:\n`));
        for (const suggestion of report.suggestions) {
          console.log(chalk.gray(`    • ${suggestion}`));
        }
      }

      console.log();
    } catch (error) {
      spinner.fail(chalk.red("Failed to check quality"));
      console.error(error);
    }
  });

program
  .command("diff")
  .description("Show what changed in context since the last scan")
  .option("-r, --root <dir>", "Project root directory", process.cwd())
  .action(async (options) => {
    const rootDir = options.root;

    if (!(await contextExists(rootDir))) {
      console.log(chalk.yellow(`No .context/ directory found. Run ${chalk.white("contextbridge scan")} first.`));
      return;
    }

    const spinner = ora("Computing context diff...").start();

    try {
      const previousFiles = await loadPreviousContext(rootDir);
      await generateAllContext(rootDir);
      const diffs = await computeDiff(rootDir, previousFiles);
      const summary = await generateDiffSummary(diffs);

      spinner.stop();
      console.log(summary);
    } catch (error) {
      spinner.fail(chalk.red("Failed to compute diff"));
      console.error(error);
    }
  });

program
  .command("prompt")
  .description("Generate an optimized system prompt from the project context")
  .option("-r, --root <dir>", "Project root directory", process.cwd())
  .option("--compact", "Generate a compact prompt (under 2000 tokens)", false)
  .option("-o, --output <file>", "Write prompt to file instead of stdout")
  .action(async (options) => {
    const rootDir = options.root;

    if (!(await contextExists(rootDir))) {
      console.log(chalk.yellow(`No .context/ directory found. Run ${chalk.white("contextbridge scan")} first.`));
      return;
    }

    const spinner = ora("Generating prompt...").start();

    try {
      const files = await readAllContext(rootDir);
      const profile = await generateProfile(rootDir);

      const template = options.compact
        ? generateCompactPrompt(profile, files)
        : generateSystemPrompt(profile, files);

      spinner.stop();

      if (options.output) {
        writeFileSync(options.output, template.content);
        console.log(chalk.green(`Prompt written to ${options.output} (~${template.tokenEstimate} tokens)`));
      } else {
        console.log(chalk.gray(`\n  ~${template.tokenEstimate} estimated tokens\n`));
        console.log(template.content);
      }
    } catch (error) {
      spinner.fail(chalk.red("Failed to generate prompt"));
      console.error(error);
    }
  });

program
  .command("serve")
  .description("Run the ContextBridge MCP server (stdio transport)")
  .action(async () => {
    console.log(chalk.cyan("Starting ContextBridge MCP server..."));
    console.log(chalk.gray("Connect via MCP client (Cline, Goose, Claude Code, etc.)"));

    try {
      const { execSync } = await import("node:child_process");
      execSync("node dist/index.js", {
        cwd: process.cwd(),
        stdio: "inherit",
      });
    } catch (error) {
      console.error(chalk.red("MCP server failed to start"));
      console.error(error);
    }
  });

program.parse();
