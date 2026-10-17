import { execFile } from "node:child_process";
import { promisify } from "node:util";
import * as vscode from "vscode";

const execFileAsync = promisify(execFile);

export function activate(context: vscode.ExtensionContext): void {
    context.subscriptions.push(
        vscode.commands.registerCommand(
            "vscode-wslpath.copyWindowsPath",
            async (resource?: vscode.Uri, selected?: vscode.Uri[]) => {
                if (vscode.env.remoteName !== "wsl") {
                    void vscode.window.showErrorMessage(
                        "WSL Path Copier is available only in a Remote - WSL window."
                    );
                    return;
                }

                const targets = selected?.length
                    ? selected
                    : [resource ?? vscode.window.activeTextEditor?.document.uri].filter(
                          (uri): uri is vscode.Uri => uri !== undefined
                      );

                if (targets.length === 0) {
                    void vscode.window.showErrorMessage(
                        "Select a file or folder in Explorer, or open a file before copying its Windows path."
                    );
                    return;
                }

                if (targets.some((uri) => uri.scheme !== "file")) {
                    void vscode.window.showErrorMessage(
                        "Only files saved on disk can be copied as a Windows path."
                    );
                    return;
                }

                try {
                    const windowsPaths = await Promise.all(
                        targets.map(async (uri) => {
                            const { stdout } = await execFileAsync("wslpath", ["-w", uri.fsPath]);
                            const windowsPath = stdout.replace(/\r?\n$/, "");

                            if (!windowsPath) {
                                throw new Error("wslpath returned an empty path.");
                            }

                            return windowsPath;
                        })
                    );

                    await vscode.env.clipboard.writeText(windowsPaths.join("\n"));
                    void vscode.window.showInformationMessage(
                        windowsPaths.length === 1
                            ? `Copied Windows path: ${windowsPaths[0]}`
                            : `Copied ${windowsPaths.length} Windows paths.`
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
