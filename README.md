# PinkHunkReader - Lightweight Local File Browser & Editor

[![Go Version](https://img.shields.io/badge/Go-1.23+-00ADD8)](https://go.dev/)
[![Wails Version](https://img.shields.io/badge/Wails-v2-red)](https://wails.io)
[![React Version](https://img.shields.io/badge/React-v18-blue)](https://reactjs.org/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

**Language**: English | [简体中文](README.zh-CN.md)

PinkHunkReader is a cross-platform local file browser built with **Wails (Go)** and **React**.
Browse a folder tree, edit text/Markdown with live preview, and preview PDF / images — without the weight of a full IDE.

Part of the **PinkHunk** series (alongside PinkHunkDB / PinkHunkGit).

---

## Features

- **Folder workspace**: open a directory, tree navigation, multi-tabs; Ctrl/Cmd+click, Shift+click, and drag-box multi-select; context menu can reveal or remove only the selected items (if a folder has no remaining items in the workspace, it is removed too; empty roots leave the workspace); Remove all folders asks for confirmation; Refresh re-lists all files under opened roots, including ones previously removed; show/hide explorer (`Ctrl+,` / `Cmd+,` by default); drag the explorer edge to resize width (remembered)
- **New file**: `Ctrl+N` / `Cmd+N`; prompt to save when closing dirty tabs. First Save As adds only that file to Explorer (not its parent folder)
- **Drag & drop / shell open**: drop files or folders onto the window; OS “Open with PinkHunkReader” uses the same open placement and parent-folder settings as in-app Open
- **Session restore**: after quitting the last window, reopen its tabs/roots on next launch (not every window you closed earlier); window size and position are remembered
- **Auto-save**: optional interval auto-save for editable tabs (Settings → General)
- **Markdown**: side-by-side edit + live preview (GFM; inline HTML allowed, e.g. centered headings; unsafe tags stripped)
- **Text / code**: Monaco editor with basic language highlighting; optional overlay highlight for timestamps / log levels / SQL / custom keywords (Settings → Highlight, on by default); editable text covers common formats including certificates and key material (`.pem` / `.key` / `.crt` / `.pub`, SSH key files), `.diff` / `.tf`, and more; JSON format/minify via `Ctrl+Alt+L` / `Cmd+Option+L` (formats the selection when text is selected, otherwise the whole buffer)
- **PDF**: page-by-page preview (PDF.js)
- **Word**: read-only `.docx` preview (HTML via mammoth), with outline when headings are available; legacy `.doc` is not previewed — save as `.docx` and reopen
- **Excel**: read-only `.xlsx` / `.xls` grid preview (column resize, double-click header to autofit, click cell to copy)
- **Images**: PNG / JPG / GIF / WebP / SVG and more
- **Large files**: text / Markdown above a configurable threshold (Settings → General, default **100MB**, minimum 1MB, no upper cap) stream into the Monaco model chunk by chunk (Monaco's own virtualized rendering keeps it smooth), prefetching the next window near the bottom edge. Paging only affects loading — files stay **editable and saveable**; saving auto-drains any not-yet-loaded tail before write. Changing the threshold applies to newly opened files.
- **Missing / renamed source**: watches parent folders of open files; same-directory external renames use OS rename events (old→new) and ask whether to reload under the new name (Notepad++-style). Size matching is only a fallback if the watcher missed it. Otherwise editable text/Markdown (non-paged) can keep the buffer; paged/binary tabs close or notify. Orphan tabs skip auto-save until you Save manually.
- **Path sandbox**: all IO stays under the opened root
- **Recent files & folders**: listed under Open Recent; count configurable in Settings → General (default 10)
- **Proxy & updates**: global proxy in Settings → Proxy; update check from About / preferences; download progress supports Pause / Resume / Cancel (Cancel asks for confirmation)
- **Appearance / highlight**: Settings → Appearance — theme mode System (default) / Light / Dark, plus a custom accent color (soft/hover tones derived automatically); Monaco follows the resolved theme. Settings → Highlight — overlay presets, per-rule colors, and custom keywords

## CI / Releases

Tag pushes `v*` on the release branch (`RELEASE_BRANCH` variable, default `main`) build the frontend and
package with Wails for:

| Platform | Asset |
|----------|-------|
| Windows AMD64 | `PinkHunkReader-*-Windows-Amd64.exe` |
| macOS ARM64 (Apple Silicon) | `PinkHunkReader-*-MacOS-Arm64.dmg` (`.zip` fallback) |

A GitHub Release is published with changelog + `SHA256SUMS`. Manual `workflow_dispatch` builds both platforms. See `.github/workflows/`.

Local cross builds:

```bash
./scripts/build.sh -platform windows/amd64
./scripts/build.sh -platform darwin/arm64
```

Use `./scripts/build.sh` instead of a bare `wails build`: the wrapper injects `app.AppVersion` / `app.AppBuildTime` from `git describe`, so the in-app update check sees the real version. Plain `wails build` leaves the version at `0.0.0`.


Requirements: Go 1.23+, Node.js 18+, [Wails CLI](https://wails.io) v2.

```bash
cd frontend
npm install
cd ..
wails dev
```

`wailsdev` / non-production builds store sessions and prefs under a separate folder (`PinkHunkReader-dev`) so they do not overwrite the release app’s cache. They also do not rewrite the OS “Open with PinkHunkReader” verb. In addition, window/session/shell state is namespaced by the executable’s full path (`instances/<key>` under the config folder), so a local build (e.g. `build/bin/PinkHunkReader.app`) and an installed copy (`/Applications/PinkHunkReader.app`) can run side by side without handing off to or replacing each other’s windows.

Build:

```bash
./scripts/build.sh
```

Run Go unit tests:

```bash
go test ./...
```

## Architecture

```text
app/        Wails bindings (OpenRoot, ListDir, ReadSlice, …)
define/     File kinds + DTO
fsx/        Path guard, tree, IO, line-window reads
frontend/   React UI: FileTree + Tabs + ViewerHost
```

Viewer routing is driven by `kind` (`markdown` / `text` / `pdf` / `image` / `excel` / `unknown`).

## Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+N` / macOS `Cmd+N` | New file |
| `Ctrl+Shift+F` / macOS `Cmd+Shift+F` | Open file |
| `Ctrl+Shift+D` / macOS `Cmd+Shift+D` | Open folder |
| `Ctrl+S` / macOS `Cmd+S` | Save current editable tab |
| `Ctrl+,` / macOS `Cmd+,` | Show / hide explorer |
| `Ctrl+Alt+L` / macOS `Cmd+Option+L` | JSON format / minify (selection or whole buffer) |
| `Ctrl+G` / macOS `Cmd+G` | Go to page (PDF) or line (text / Markdown) |
| `F11` | Toggle full screen |

Shortcuts can be changed in **Settings**.

## License

MIT — see [LICENSE](LICENSE).
