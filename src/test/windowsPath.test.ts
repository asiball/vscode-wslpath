import * as assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { describe, it } from "node:test";
import { promisify } from "node:util";
import {
    copiedMessage,
    parseWslpathOutput,
    pickTargets,
    toClipboardText,
    toWindowsPaths,
    type WslpathRunner,
} from "../windowsPath";

const execFileAsync = promisify(execFile);

describe("parseWslpathOutput", () => {
    it("removes a trailing LF", () => {
        assert.equal(parseWslpathOutput("C:\\work\\example\n"), "C:\\work\\example");
    });

    it("removes a trailing CRLF", () => {
        assert.equal(parseWslpathOutput("C:\\work\\example\r\n"), "C:\\work\\example");
    });

    it("keeps output without a line break as is", () => {
        assert.equal(parseWslpathOutput("C:\\work"), "C:\\work");
    });

    it("removes only one trailing line break", () => {
        assert.equal(parseWslpathOutput("C:\\work\n\n"), "C:\\work\n");
    });

    it("keeps trailing spaces that are part of the name", () => {
        assert.equal(parseWslpathOutput("C:\\work\\name  \n"), "C:\\work\\name  ");
    });

    it("keeps UNC paths for the WSL filesystem", () => {
        assert.equal(
            parseWslpathOutput("\\\\wsl.localhost\\Ubuntu\\home\\user\\a b.txt\n"),
            "\\\\wsl.localhost\\Ubuntu\\home\\user\\a b.txt"
        );
    });

    it("keeps non-ASCII names", () => {
        assert.equal(parseWslpathOutput("C:\\作業\\メモ.txt\n"), "C:\\作業\\メモ.txt");
    });

    it("throws when the output is empty", () => {
        assert.throws(() => parseWslpathOutput(""), /empty path/);
        assert.throws(() => parseWslpathOutput("\n"), /empty path/);
        assert.throws(() => parseWslpathOutput("\r\n"), /empty path/);
    });
});

describe("toWindowsPaths", () => {
    const fakeWslpath: WslpathRunner = async (fsPath) => {
        if (fsPath.startsWith("/mnt/c/")) {
            return `C:\\${fsPath.slice("/mnt/c/".length).replaceAll("/", "\\")}\n`;
        }
        return `\\\\wsl.localhost\\Ubuntu${fsPath.replaceAll("/", "\\")}\n`;
    };

    it("converts every path and keeps the order", async () => {
        const result = await toWindowsPaths(
            ["/mnt/c/work/example", "/home/user/project", "/mnt/c/a b/c.txt"],
            fakeWslpath
        );
        assert.deepEqual(result, [
            "C:\\work\\example",
            "\\\\wsl.localhost\\Ubuntu\\home\\user\\project",
            "C:\\a b\\c.txt",
        ]);
    });

    it("keeps the order even when the runs finish out of order", async () => {
        const delays: Record<string, number> = { "/a": 30, "/b": 0, "/c": 10 };
        const slow: WslpathRunner = (fsPath) =>
            new Promise((resolve) => setTimeout(() => resolve(`X:${fsPath}\n`), delays[fsPath]));

        assert.deepEqual(await toWindowsPaths(["/a", "/b", "/c"], slow), ["X:/a", "X:/b", "X:/c"]);
    });

    it("passes each path to the runner unchanged", async () => {
        const seen: string[] = [];
        const record: WslpathRunner = async (fsPath) => {
            seen.push(fsPath);
            return "C:\\x\n";
        };

        await toWindowsPaths(["/home/user/space at end ", "/tmp/$(not a command)"], record);
        assert.deepEqual(seen, ["/home/user/space at end ", "/tmp/$(not a command)"]);
    });

    it("returns an empty list for no paths without running wslpath", async () => {
        let calls = 0;
        const count: WslpathRunner = async () => {
            calls++;
            return "C:\\x\n";
        };

        assert.deepEqual(await toWindowsPaths([], count), []);
        assert.equal(calls, 0);
    });

    it("rejects when wslpath fails for any path", async () => {
        const failing: WslpathRunner = async (fsPath) => {
            if (fsPath === "/bad") {
                throw new Error("wslpath: /bad: No such file or directory");
            }
            return "C:\\ok\n";
        };

        await assert.rejects(toWindowsPaths(["/ok", "/bad"], failing), /No such file/);
    });

    it("rejects when wslpath prints nothing", async () => {
        await assert.rejects(toWindowsPaths(["/x"], async () => ""), /empty path/);
    });
});

describe("pickTargets", () => {
    it("uses every selected item when there is a selection", () => {
        assert.deepEqual(pickTargets("clicked", ["a", "b"], "editor"), ["a", "b"]);
    });

    it("returns a copy, not the selection array itself", () => {
        const selected = ["a"];
        const result = pickTargets(undefined, selected, undefined);
        assert.notEqual(result, selected);
    });

    it("falls back to the clicked item when the selection is empty", () => {
        assert.deepEqual(pickTargets("clicked", [], "editor"), ["clicked"]);
    });

    it("uses the clicked item when there is no selection", () => {
        assert.deepEqual(pickTargets("clicked", undefined, "editor"), ["clicked"]);
    });

    it("uses the active editor when run from the Command Palette", () => {
        assert.deepEqual(pickTargets(undefined, undefined, "editor"), ["editor"]);
    });

    it("returns nothing when there is no target at all", () => {
        assert.deepEqual(pickTargets(undefined, undefined, undefined), []);
    });
});

describe("toClipboardText", () => {
    it("writes one path as is", () => {
        assert.equal(toClipboardText(["C:\\a"]), "C:\\a");
    });

    it("writes one path per line without a trailing line break", () => {
        assert.equal(toClipboardText(["C:\\a", "C:\\b"]), "C:\\a\nC:\\b");
    });
});

describe("copiedMessage", () => {
    it("shows the path when one path was copied", () => {
        assert.equal(copiedMessage(["C:\\work"]), "Copied Windows path: C:\\work");
    });

    it("shows the count when several paths were copied", () => {
        assert.equal(copiedMessage(["C:\\a", "C:\\b", "C:\\c"]), "Copied 3 Windows paths.");
    });
});

// Runs only inside WSL, where the real wslpath command exists.
describe("real wslpath (WSL only)", async () => {
    const available = await execFileAsync("wslpath", ["-w", "/"]).then(
        () => true,
        () => false
    );

    it("converts /mnt/c to C:\\", { skip: !available && "wslpath is not available" }, async () => {
        const runReal: WslpathRunner = async (fsPath) =>
            (await execFileAsync("wslpath", ["-w", fsPath])).stdout;

        assert.deepEqual(await toWindowsPaths(["/mnt/c"], runReal), ["C:\\"]);
    });
});
