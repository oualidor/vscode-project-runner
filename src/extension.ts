import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';

export function activate(context: vscode.ExtensionContext) {
  const workspaceFolders = vscode.workspace.workspaceFolders;
  if (!workspaceFolders) return;

  const rootPath = workspaceFolders[0].uri.fsPath;
  const vscodeFolder = path.join(rootPath, '.vscode');
  if (!fs.existsSync(vscodeFolder)) fs.mkdirSync(vscodeFolder);

  const launchFile = path.join(vscodeFolder, 'launch.json');
  let launchJson: any = { version: "0.2.0", configurations: [] };

  if (fs.existsSync(launchFile)) {
    try {
      launchJson = JSON.parse(fs.readFileSync(launchFile, 'utf8'));
    } catch (err) {
      vscode.window.showErrorMessage('Failed to parse existing launch.json. Using default.');
    }
  }

  let addedAny = false;

  // ---- Detect Laravel ----
  const artisanPath = path.join(rootPath, 'artisan');
  if (fs.existsSync(artisanPath)) {
    addedAny = addConfig(launchJson, 'Laravel Serve', 'php', ['artisan', 'serve']) || addedAny;
  }

  // ---- Detect Node projects ----
  const packageJsonPath = path.join(rootPath, 'package.json');
  if (fs.existsSync(packageJsonPath)) {
    const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
    const scripts = packageJson.scripts || {};

    // Next.js
    if (scripts['dev'] && scripts['dev'].includes('next')) {
      addedAny = addConfig(launchJson, 'Next.js Dev', 'npm', ['run', 'dev']) || addedAny;
    }

    // React
    if (scripts['start'] && scripts['start'].includes('react-scripts')) {
      addedAny = addConfig(launchJson, 'React Start', 'npm', ['start']) || addedAny;
    }

    // NestJS
    if (scripts['start:dev'] && scripts['start:dev'].includes('nest')) {
      addedAny = addConfig(launchJson, 'NestJS Dev', 'npm', ['run', 'start:dev']) || addedAny;
    }
  }

  if (addedAny) {
    fs.writeFileSync(launchFile, JSON.stringify(launchJson, null, 4));
    vscode.window.showInformationMessage('Project Runner: Launch configurations updated!');
  }
}

export function deactivate() { }

// ---- Helper to add config if missing ----
function addConfig(launchJson: any, name: string, runtimeExecutable: string, runtimeArgs: string[]): boolean {
  const exists = launchJson.configurations.some((c: any) => c.name === name);
  if (!exists) {
    launchJson.configurations.push({
      name,
      type: 'node',
      request: 'launch',
      runtimeExecutable,
      runtimeArgs,
      console: 'integratedTerminal',
      cwd: '${workspaceFolder}'
    });
    return true;
  }
  return false;
}