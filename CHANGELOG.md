# Changelog

All notable changes to Protonode are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and version numbers follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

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

[Unreleased]: https://github.com/X00LA/Protonode/compare/v0.1.0...main
[0.1.0]: https://github.com/X00LA/Protonode/releases/tag/v0.1.0
