# WSL Path Copier

Copy a file or folder open through Remote - WSL as a Windows path.

## Use

- In the Explorer, right-click a file or folder and select **WSL Path: Copy Windows Path**.
- With an editor open, run **WSL Path: Copy Windows Path** from the Command Palette.
- With an editor focused, press `Ctrl+Alt+C`.

The extension runs `wslpath -w` in the WSL extension host, then copies the resulting path through the VS Code clipboard API. For example, `/mnt/c/work/example` becomes `C:\work\example`; paths in the WSL filesystem are typically copied as `\\wsl.localhost\<distribution>\...`.

The command is shown only in a Remote - WSL window.

## Development

```sh
npm install
npm run compile
```

Use **Run Extension** in VS Code to launch an Extension Development Host connected to WSL.
