import { execFile } from "node:child_process";
import { promisify } from "node:util";
import * as vscode from "vscode";
import {
    copiedMessage,
    pickTargets,
    toClipboardText,
    toWindowsPaths,
    type WslpathRunner,
} from "./windowsPath";

const execFileAsync = promisify(execFile);

const runWslpath: WslpathRunner = async (fsPath) => {
    const { stdout } = await execFileAsync("wslpath", ["-w", fsPath]);
    return stdout;
};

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

                const targets = pickTargets(
                    resource,
                    selected,
                    vscode.window.activeTextEditor?.document.uri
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
                    const windowsPaths = await toWindowsPaths(
                        targets.map((uri) => uri.fsPath),
                        runWslpath
                    );

                    await vscode.env.clipboard.writeText(toClipboardText(windowsPaths));
                    void vscode.window.showInformationMessage(copiedMessage(windowsPaths));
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
