# WSL Path Copier

Right-click a file or folder in a Remote - WSL window and copy its **Windows path**.

| WSL path | Copied Windows path |
|---|---|
| `/mnt/c/work/example.txt` | `C:\work\example.txt` |
| `/mnt/d/data` | `D:\data` |
| `/home/user/project` | `\\wsl.localhost\Ubuntu\home\user\project` |

Paste the result into File Explorer or any other Windows app.

- `Ubuntu` is replaced with the name of your WSL distribution.
- Some Windows versions return `\\wsl$\<distribution>\...` instead of `\\wsl.localhost\<distribution>\...`. The extension copies whatever `wslpath -w` returns.

![The WSL Path: Copy Windows Path command in the Explorer context menu](images/screenshot-context-menu.png)

## Use

- **Explorer:** right-click a file or folder and select **WSL Path: Copy Windows Path**. If several items are selected, all of their paths are copied, one per line.
- **Command Palette:** with an editor open, run **WSL Path: Copy Windows Path** to copy the path of the current file.

The command is shown only in a Remote - WSL window.

## Keyboard shortcut

No keybinding is assigned by default. To add one, open **Preferences: Open Keyboard Shortcuts (JSON)** and add an entry such as:

```json
{
  "key": "ctrl+alt+c",
  "command": "vscode-wslpath.copyWindowsPath",
  "when": "editorTextFocus && remoteName == wsl"
}
```

## How it works

The extension runs `wslpath -w` in the WSL extension host, then copies the resulting path through the VS Code clipboard API.

## Development

```sh
npm install
npm run compile
```

Use **Run Extension** in VS Code to launch an Extension Development Host connected to WSL.
