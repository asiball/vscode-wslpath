// Logic that does not depend on the VS Code API, kept separate so unit tests can load it directly.

/** Runs `wslpath -w <path>` and returns its stdout. Tests pass a fake. */
export type WslpathRunner = (fsPath: string) => Promise<string>;

/**
 * Extracts the Windows path from the stdout of `wslpath -w`.
 *
 * Only the single trailing line break is removed. Trailing spaces are kept,
 * because they can be part of a valid file name.
 */
export function parseWslpathOutput(stdout: string): string {
    const windowsPath = stdout.replace(/\r?\n$/, "");

    if (!windowsPath) {
        throw new Error("wslpath returned an empty path.");
    }

    return windowsPath;
}

/** Converts WSL paths to Windows paths, keeping the given order. */
export async function toWindowsPaths(
    fsPaths: readonly string[],
    run: WslpathRunner
): Promise<string[]> {
    return Promise.all(fsPaths.map(async (fsPath) => parseWslpathOutput(await run(fsPath))));
}

/**
 * Decides which items the command acts on: every selected item when several
 * are selected in the Explorer, otherwise the clicked item, otherwise the
 * file in the active editor.
 */
export function pickTargets<T>(
    resource: T | undefined,
    selected: readonly T[] | undefined,
    activeDocument: T | undefined
): T[] {
    if (selected && selected.length > 0) {
        return [...selected];
    }

    const target = resource ?? activeDocument;
    return target === undefined ? [] : [target];
}

/** Text written to the clipboard: one path per line. */
export function toClipboardText(windowsPaths: readonly string[]): string {
    return windowsPaths.join("\n");
}

/** Message shown after copying. */
export function copiedMessage(windowsPaths: readonly string[]): string {
    return windowsPaths.length === 1
        ? `Copied Windows path: ${windowsPaths[0]}`
        : `Copied ${windowsPaths.length} Windows paths.`;
}
