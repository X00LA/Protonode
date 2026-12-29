# Changelog

All notable changes to Protonode are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and version numbers follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- **Introduction:** learn the basics step by step in a sample project. Protonode notices when a step is done
- **Help:** short explanations of all functions and the keyboard shortcuts, in all languages. Open it with F1 or the new button in the toolbar
- An empty project shows how to begin

### Changed

- The settings are a symbol in the toolbar, so that it needs less space

## [0.4.0] - 2026-12-29

### Added

- **Version history:** every time a project is saved, Protonode keeps a version of it. Look at the differences to the open project, give important versions a name and restore any of them. Restoring can be undone
- **Project name:** choose it for a new project, or change it in the side panel while nothing is selected. It is shown in the title of the window and used for exported files
- **Other formats:** export a diagram as JSON Canvas (for example for Obsidian) or Mermaid, and the whole project as a Markdown document. Files in these formats can be imported as new projects. Nodes without positions are arranged automatically
- **Projects in a single file:** export a whole project with its images as a `.protonode` file to share it or as a backup. Import such files with the new button or by dropping them into the window, or open them directly with Protonode. Zipped project folders can be imported as well

### Changed

- Undo and redo are symbols in the toolbar, so that it needs less space
- Images of deleted nodes stay in the project folder as long as a version needs them

## [0.3.0] - 2026-12-29

### Added

- **Groups:** put nodes into named, colored frames, move them together and collapse them to a small box. Nodes join and leave a group by drag and drop
- **Nested diagrams:** every node can have its own diagram, on as many levels as needed. Connections to nodes in other diagrams are kept, and the search finds everything
- **Project templates:** start a new project with types and example nodes for a role-playing game, a game world or game mechanics, in all languages
- **Own templates:** save a project as a template, with or without its nodes
- **Own node types:** with a name, a color and fields that every node of the type offers as properties
- **Kinds of fields:** text, number or a choice of fixed options
- **Own connection types:** with a name and a color
- **Filter:** show only nodes with certain types, stages, flags, tags or property values, including number ranges and options. Other nodes are faded or hidden

### Changed

- Export saves the diagram that is open, not the ones inside of its nodes
- "New" opens a window to choose a template or an empty project
- Projects are saved in version 3 of the file format. Older projects are converted when they are saved. Protonode 0.2.0 and older cannot open the new version.

## [0.2.0] - 2026-12-29

### Added

- **Status of nodes:** choose a stage (idea, considered, planned, approved or finished) and any number of flags (bugged, needs testing, needs further discussion, on hold), also for several nodes at once
- **Display of the status:** a colored frame and icons on the node, also in exported images
- **Tags for the status:** added and removed automatically, so that the search finds all nodes with a status
- **Images:** add PNG, JPEG, GIF and WebP files to nodes with a button or by drag and drop, and show one of them on the node
- **Export:** save the whole project as PNG or SVG, on request with a transparent background
- **File format:** documentation for everybody who wants to use projects in other programs

### Changed

- Projects are saved in version 2 of the file format. Older projects are converted when they are saved. Protonode 0.1.0 cannot open the new version.

## [0.1.0] - 2026-12-28

First release to download.

### Added

- **Canvas:** add, move, connect and delete nodes, with zoom, overview map and selection of several nodes
- **Node types:** character, location, item, mechanic, level, story element and a generic node
- **Connection types:** "is related to", "requires", "unlocks" and "is located in", with an optional label
- **Side panel:** edit the name, type, description, tags and properties of nodes, and the type and label of connections
- **Markdown:** formatted display of descriptions
- **Search:** find nodes and connections with Ctrl+F
- **Undo and redo:** for every change to a project
- **Projects:** create, open and save projects as local folders, with a warning before unsaved changes are lost
- **Snapping:** nodes align to the grid, can be turned off in the settings
- **Appearance:** light and dark theme, six color themes for nodes, adjustable thickness of connections
- **Languages:** Chinese (Simplified), Czech, Dutch, English, French, German, Italian, Japanese, Korean, Polish, Portuguese (Brazilian), Russian, Spanish, Turkish and Ukrainian
- **Packages:** Windows and Linux versions that start without installation and without a terminal

### Changed

- The grid consists of continuous lines instead of dots
- The buttons for new nodes are in their own bar on the left instead of in the toolbar
- Arrowheads have the same color as their connection and grow with its thickness

### Fixed

- Moving nodes with the arrow keys was not saved
- Projects stayed marked as unsaved after undoing all changes
- Error messages when opening or saving a project were hard to understand

[Unreleased]: https://github.com/X00LA/Protonode/compare/v0.4.0...main
[0.4.0]: https://github.com/X00LA/Protonode/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/X00LA/Protonode/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/X00LA/Protonode/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/X00LA/Protonode/releases/tag/v0.1.0
