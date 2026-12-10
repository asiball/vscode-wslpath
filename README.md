# WSL Path Copier

[![CI](https://github.com/asiball/vscode-wslpath/actions/workflows/ci.yml/badge.svg)](https://github.com/asiball/vscode-wslpath/actions/workflows/ci.yml)

Copy a file or folder open through Remote - WSL as a Windows path.

This converts in the WSL → Windows direction, so you can paste the path into Windows apps such as File Explorer. Many other extensions convert the other way, from Windows paths to `/mnt/c/...`.

| WSL path | Copied Windows path |
| --- | --- |
| `/mnt/c/work/example` | `C:\work\example` |
| `/home/user/project` | `\\wsl.localhost\<distribution>\home\user\project` |

## Requirements

- VS Code 1.85 or later.
- A window connected to WSL with the [WSL extension](https://marketplace.visualstudio.com/items?itemName=ms-vscode-remote.remote-wsl) (formerly Remote - WSL).
- `wslpath`, which ships with WSL. Nothing else needs to be installed.

## Install

Search for **WSL Path Copier** in the Extensions view, or run:

```sh
code --install-extension asiball.vscode-wslpath
```

The extension runs on the WSL side. In a WSL window, install it with **Install in WSL**.

## Use

- In the Explorer, right-click a file or folder and select **WSL Path: Copy Windows Path**. If several items are selected, all of their paths are copied, one per line.
- With an editor open, run **WSL Path: Copy Windows Path** from the Command Palette.

A notification shows the copied path, or the number of paths when several were copied.

### Keybinding

No keybinding is assigned by default. To add one, open **Preferences: Open Keyboard Shortcuts (JSON)** and add an entry such as:

```json
{
  "key": "ctrl+alt+c",
  "command": "vscode-wslpath.copyWindowsPath",
  "when": "editorTextFocus && remoteName == wsl"
}
```

## How it works

The extension runs `wslpath -w <path>` in the WSL extension host, removes the trailing line break from its output, and copies the result through the VS Code clipboard API. The path is passed to `wslpath` as an argument, not through a shell, so spaces and special characters in names are safe. Trailing spaces in a name are kept.

## Troubleshooting

- **The command is not in the menu or the Command Palette.** It is shown only in a window connected to WSL. Check that the remote indicator in the lower-left corner shows WSL.
- **"Only files saved on disk can be copied as a Windows path."** The editor holds an unsaved or virtual document. Save it first.
- **"Unable to convert the path with wslpath."** `wslpath` failed or printed nothing. The message includes the reason. Run `wslpath -w <path>` in a WSL terminal to check.

## Development

Requires Node.js 22 or later.

```sh
npm install
npm run compile   # build to out/
npm run check     # type check only
npm test          # build, then run the unit tests
```

Use **Run Extension** in VS Code to launch an Extension Development Host connected to WSL.

### Project layout

- `src/extension.ts`: registers the command and talks to the VS Code API.
- `src/windowsPath.ts`: the logic that does not need VS Code (choosing the targets, reading the `wslpath` output, building the clipboard text and the message).
- `src/test/`: unit tests for `windowsPath.ts`, run with the Node.js built-in test runner. `wslpath` is replaced by a fake, so the tests run on any OS. One extra test calls the real `wslpath` and runs only inside WSL.

GitHub Actions runs the type check and the unit tests on every push to `main` and on pull requests.

## License

[MIT](LICENSE)
