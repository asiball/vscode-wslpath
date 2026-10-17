import { execFile } from "node:child_process";
import { promisify } from "node:util";
import * as vscode from "vscode";

const execFileAsync = promisify(execFile);

export function activate(context: vscode.ExtensionContext): void {
    context.subscriptions.push(
        vscode.commands.registerCommand(
            "vscode-wslpath.copyWindowsPath",
            async (resource?: vscode.Uri) => {
                if (vscode.env.remoteName !== "wsl") {
                    void vscode.window.showErrorMessage(
                        "WSL Path Copier is available only in a Remote - WSL window."
                    );
                    return;
                }

                const target = resource ?? vscode.window.activeTextEditor?.document.uri;

                if (!target) {
                    void vscode.window.showErrorMessage(
                        "Select a file or folder in Explorer, or open a file before copying its Windows path."
                    );
                    return;
                }

                try {
                    const { stdout } = await execFileAsync("wslpath", ["-w", target.fsPath]);
                    const windowsPath = stdout.trim();

                    if (!windowsPath) {
                        throw new Error("wslpath returned an empty path.");
                    }

                    await vscode.env.clipboard.writeText(windowsPath);
                    void vscode.window.showInformationMessage(
                        `Copied Windows path: ${windowsPath}`
                    );
                } catch (error) {
                    const detail = error instanceof Error ? ` ${error.message}` : "";
                    void vscode.window.showErrorMessage(
                        `Unable to convert the path with wslpath.${detail}`
                    );
                }
            }
        )
    );
}

export function deactivate(): void {}
