import * as vscode from "vscode";
import {
  generateAllContext,
  generateProfile,
  readAllContext,
  computeQualityReport,
  generateSystemPrompt,
  contextExists,
} from "@contextbridge/core";

let outputChannel: vscode.OutputChannel;

export function activate(context: vscode.ExtensionContext) {
  outputChannel = vscode.window.createOutputChannel("ContextBridge");

  context.subscriptions.push(
    vscode.commands.registerCommand("contextbridge.scan", async () => {
      const rootDir = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
      if (!rootDir) {
        vscode.window.showErrorMessage("No workspace folder open");
        return;
      }

      try {
        vscode.window.withProgress(
          {
            location: vscode.ProgressLocation.Notification,
            title: "ContextBridge: Scanning project...",
            cancellable: false,
          },
          async () => {
            const profile = await generateAllContext(rootDir);
            vscode.window.showInformationMessage(
              `ContextBridge: Context generated for ${profile.name} (${profile.language})`,
            );
          },
        );
      } catch (error) {
        vscode.window.showErrorMessage(`ContextBridge scan failed: ${error}`);
        outputChannel.appendLine(`Scan error: ${error}`);
      }
    }),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("contextbridge.showStatus", async () => {
      const rootDir = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
      if (!rootDir || !(await contextExists(rootDir))) {
        vscode.window.showWarningMessage("No .context/ directory found. Run 'ContextBridge: Scan' first.");
        return;
      }

      const files = await readAllContext(rootDir);
      const report = computeQualityReport(files);

      outputChannel.clear();
      outputChannel.appendLine(`Context Quality Score: ${report.overallScore}/100\n`);

      for (const file of report.files) {
        outputChannel.appendLine(`  ${file.file}: ${file.score}/100`);
        for (const issue of file.issues) {
          outputChannel.appendLine(`    ⚠ ${issue}`);
        }
      }

      if (report.suggestions.length > 0) {
        outputChannel.appendLine("\nSuggestions:");
        for (const s of report.suggestions) {
          outputChannel.appendLine(`  • ${s}`);
        }
      }

      outputChannel.show();
    }),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("contextbridge.generatePrompt", async () => {
      const rootDir = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
      if (!rootDir || !(await contextExists(rootDir))) {
        vscode.window.showWarningMessage("No .context/ directory found. Run 'ContextBridge: Scan' first.");
        return;
      }

      const files = await readAllContext(rootDir);
      const profile = await generateProfile(rootDir);
      const template = generateSystemPrompt(profile, files);

      const doc = await vscode.workspace.openTextDocument({
        content: template.content,
        language: "markdown",
      });
      await vscode.window.showTextDocument(doc);
    }),
  );
}

export function deactivate() {}
