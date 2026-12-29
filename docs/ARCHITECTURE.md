# Architecture

Protonode is split into parts with one job each. Dependencies only point in one direction:

```
apps/desktop  ──►  packages/editor  ──►  packages/i18n  ──►  packages/core
```

The desktop app also uses `i18n` directly, for the texts of its system dialogs.

| Part | Job | Must not use |
|---|---|---|
| `packages/core` | Data model, operations, undo history, file format, storage interface | Browser, Node.js, React |
| `packages/i18n` | Texts in all languages | Browser, Node.js, React |
| `packages/editor` | User interface: canvas, toolbar, shortcuts | Node.js, Electron |
| `apps/desktop` | Window, dialogs, local files | – |

The TypeScript settings of each part enforce this: a file access in the editor, for example, does not compile.

The team server (Milestone 4) will be added as `apps/server`. It will reuse `core` and show the same `editor` in the browser.

## Where to find what

```
packages/core/src/
  appearance/    Available languages and themes
  model/         Project, nodes, their status, connections, types and functions to create them
  diagrams/      Which nodes belong to which diagram, and moving them to another one
  groups/        Which nodes belong to a group when something is moved or resized
  operations/    All possible changes, and undo/redo
  search/        Search in nodes, groups and connections, filter for nodes
  format/        Reading and writing project files, also as a single file
  exchange/      Import and export of other formats, and the arrangement of imported nodes
  storage/       Interface for loading and saving
  versions/      Which versions are kept, and what is different between two of them
packages/i18n/src/
  index.ts       List of the languages and their names
  languages/     One file per language with all texts
packages/editor/src/
  Editor.tsx     Puts the parts of the interface together
  state/         Open project, unsaved changes, shortcuts
  canvas/        Display of one diagram (React Flow)
  diagrams/      Opening diagrams, and the path to the open one
  groups/        Display of groups, and functions to create them
  images/        Images of the open project
  export/        Dialog for the export, and export as PNG and SVG
  import/        Import of project files with a button or by drag and drop
  dialog/        Frame for all dialogs
  inspector/     Side panel to edit the selected node, group or connection
  templates/     Built-in templates, the sample project, and the dialog for new projects
  help/          Help dialog, and the introduction with its steps
  search/        Search field
  filter/        Filter panel, and which nodes are faded or hidden
  status/        Colors and icons for the status of nodes
  types/         All types of the open project, and the dialog to edit them
  versions/      Dialog with the version history
  markdown/      Formatted display of Markdown
  settings/      Settings dialog, themes and node colors
  i18n/          Passes the texts of the chosen language to the interface
  toolbar/       Toolbar and bar with the node types
apps/desktop/
  build/         Icon and start files for Linux
  scripts/       Last step of packaging, and a start test for the finished app
apps/desktop/src/
  main/          Electron main process: window, dialogs, files
  preload/       Passes the allowed functions to the window
  shared/        Definition of these functions
  renderer/      Starts the editor and connects it to local files
```

Tests are in the `test` folder of each part. On every push to GitHub, `.github/workflows/check.yml` runs them on Linux and Windows, builds both packages and starts them.

## Rules

- **Changes are operations.** A project is never changed directly, only through an `Operation`. Operations that belong together form one undo step, and so does typing in one text field. The team server will use the same operations.
- **The editor does not know where projects are stored.** It only uses the `ProjectStorage` interface.
- **The window has no direct access to the computer.** It can only call the functions in `desktopBridge.ts`, and can only save to folders the user has chosen.
- **What lies in the frame of a group belongs to it.** The center of a node decides. The project stores the membership, so moving a group is a single operation. Only the functions in `packages/core/src/groups` change it.
- **Images are never deleted while undo or a version needs them.** The project only contains their names. Files that are no longer used are deleted when saving.
- **Project files are checked when opened.** Invalid files are rejected with a message.

## Project files

A project is a folder. It contains `protonode.json`, the images as separate files and earlier versions of the project. All details are in [FILE_FORMAT.md](FILE_FORMAT.md).

For sharing, `packages/core/src/format/projectArchive.ts` packs the contents of such a folder into a single file without earlier versions. The editor treats an imported file like a new project: it has no folder until it is saved.

A version is a complete copy of the project file. This needs more space than storing only the changes, but every version can be opened on its own, even if others are damaged. `versionsToRemove` decides which ones are deleted. Restoring a version is the operation `replaceContents`, so it can be undone.

Templates that users save are project folders as well. The desktop app keeps them in the folder `templates` of its data folder. The built-in templates are in `packages/editor/src/templates/builtInTemplates.ts`, and their texts in `packages/i18n`.

When the format changes, increase `FORMAT_VERSION`, convert older versions in `convertOldVersion` and describe the change in that document.

## Packages

`npm run package:win` and `npm run package:linux` create the finished app in `release`:

1. `electron-vite` bundles the code and collects the license texts of all libraries in it.
2. `electron-builder` adds Electron. Its settings are in `apps/desktop/electron-builder.yml`.
3. `scripts/finishPackage.mjs` creates the final folder or archive.

The icon is in `apps/desktop/build`: `icon.ico` for Windows and `icon.png` for Linux. If the design in `docs/icons` changes, replace both.

Both packages can be built on Windows. The script therefore sets the Linux file permissions itself.

On Linux, `start.sh` adds Protonode to the application menu. If the system does not allow the Chromium sandbox, it starts the app with `--no-sandbox`.

## Releases

Releases are built, tested and published by GitHub (`.github/workflows/release.yml`):

1. Set the new version: `npm version <version> --no-git-tag-version`, and the same again with `-w @protonode/desktop`.
2. In `CHANGELOG.md`, move the entries from "Unreleased" to a section with the version and the date. This section becomes the release notes.
3. Commit and push to `main`, and wait until the check has passed.
4. Push the tag: `git tag v<version>` and `git push origin v<version>`.

## Example: adding a built-in node type

Users can add types to their projects themselves. This is only for types that every project should have.

1. Add it to `BUILT_IN_NODE_TYPES` in `packages/core/src/model/types.ts`.
2. Add its names in every language in `packages/i18n/src/languages`.
3. Add its colors in `packages/editor/src/settings/nodeColors.ts`.
4. Older versions of Protonode cannot open projects with the new type, so increase `FORMAT_VERSION`.

The type check fails until nothing is missing.

## Example: adding a status

1. Add it to `NODE_STAGES` or `NODE_FLAGS` in `packages/core/src/model/status.ts`. The order of the flags decides which one gives the node its frame.
2. Add its name in every language in `packages/i18n/src/languages`.
3. Add its colors and its icon in `packages/editor/src/status/statusStyle.ts`.
4. Older versions of Protonode cannot open projects with the new status, so increase `FORMAT_VERSION`.

## Example: adding a language

1. Add its code to `LANGUAGES` in `packages/core/src/appearance/appearance.ts`.
2. Copy `packages/i18n/src/languages/en.ts`, translate it and register it in `packages/i18n/src/index.ts`.

Here, too, the type check shows what is missing. Languages written from right to left also need a mirrored layout, which does not exist yet.

The languages other than English and German have not been checked by native speakers yet. Corrections are welcome.
