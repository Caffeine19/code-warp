import * as vscode from "vscode";
import * as os from "os";
import * as path from "path";
import { getWarpActionUri } from "./uri";
import { scanLaunchConfigs, LaunchConfigEntry } from "./launch-config";

/**
 * Get the workspace folder path for the current context
 */
const getWorkspacePath = (uri?: vscode.Uri): string => {
  const homedir = os.homedir();

  if (!uri) {
    // Should just throw an error
    return homedir;
  }

  // If we have a specific URI (e.g., from context menu), use its folder
  const workspaceFolder = vscode.workspace.getWorkspaceFolder(uri);
  if (workspaceFolder) {
    return workspaceFolder.uri.fsPath;
  }

  // If no workspace folder found, use the directory of the file
  if (uri.scheme === "file") {
    return path.dirname(uri.fsPath);
  }

  // Fallback to first workspace folder
  // Should handle multi root workspace, if length equals 0, just use the first one 
  // If the length lg then 1, should show a picked, let the user choose the entry 
  if (vscode.workspace.workspaceFolders?.length) {
    return vscode.workspace.workspaceFolders[0].uri.fsPath;
  }

  return homedir;
};

/**
 * Open Warp terminal in a new window with the specified path
 */
async function openWarpInNewWindow(uri?: vscode.Uri): Promise<void> {
  const workspacePath = getWorkspacePath(uri);
  const warpUri = getWarpActionUri.newWindow(workspacePath);
  console.log(`Opening Warp window with path: ${workspacePath}`);
  console.log(`Warp URI: ${warpUri}`);

  const success = await vscode.env.openExternal(vscode.Uri.parse(warpUri));

  if (!success) {
    vscode.window.showErrorMessage(
      "Failed to open Warp terminal. Make sure Warp is installed and supports URI schemes.",
    );
  }
}

/**
 * Open Warp terminal in a new tab with the specified path
 */
async function openWarpInNewTab(uri?: vscode.Uri): Promise<void> {
  const workspacePath = getWorkspacePath(uri);
  const warpUri = getWarpActionUri.newTab(workspacePath);
  console.log(`Opening Warp tab with path: ${workspacePath}`);
  console.log(`Warp URI: ${warpUri}`);

  const success = await vscode.env.openExternal(vscode.Uri.parse(warpUri));

  if (!success) {
    vscode.window.showErrorMessage(
      "Failed to open Warp terminal. Make sure Warp is installed and supports URI schemes.",
    );
  }
}

/**
 * Show a QuickPick of available launch configurations.
 * Returns the selected LaunchConfigEntry, or undefined if cancelled.
 */
async function pickLaunchConfiguration(): Promise<
  LaunchConfigEntry | undefined
> {
  const configs = await scanLaunchConfigs();

  if (configs.length === 0) {
    vscode.window.showWarningMessage(
      "No launch configurations found. Create one in Warp terminal first.",
    );
    return undefined;
  }

  const items = configs.map((c: LaunchConfigEntry) => ({
    label: c.name,
    description: c.fileName,
    config: c,
  }));

  const picked = await vscode.window.showQuickPick(items, {
    placeHolder: "Select a Warp configuration",
    matchOnDescription: true,
    matchOnDetail: true,
  });

  return picked?.config;
}

/**
 * Open a Warp Launch Configuration or Tab Config
 */
async function openLaunchConfiguration(): Promise<void> {
  const config = await pickLaunchConfiguration();
  if (!config) {
    return;
  }

  const warpUri = getWarpActionUri.launchConfiguration(config.name);
  console.log(`Opening launch configuration: ${config.name}`);
  console.log(`Warp URI: ${warpUri}`);

  const success = await vscode.env.openExternal(vscode.Uri.parse(warpUri));

  if (!success) {
    vscode.window.showErrorMessage(
      "Failed to open Warp launch configuration. Make sure Warp is installed.",
    );
  }
}

export function activate(context: vscode.ExtensionContext) {
  console.log("Warp Terminal extension is now active!");

  // Register the commands
  const disposableWindow = vscode.commands.registerCommand(
    "warp-terminal.openInNewWindow",
    openWarpInNewWindow,
  );

  const disposableTab = vscode.commands.registerCommand(
    "warp-terminal.openInNewTab",
    openWarpInNewTab,
  );

  const disposableLaunchConfig = vscode.commands.registerCommand(
    "warp-terminal.openLaunchConfiguration",
    openLaunchConfiguration,
  );

  context.subscriptions.push(
    disposableWindow,
    disposableTab,
    disposableLaunchConfig,
  );

  // Show activation message
  vscode.window.showInformationMessage("Warp Terminal extension activated!");
}

export function deactivate() {
  console.log("Warp Terminal extension is now deactivated!");
}
