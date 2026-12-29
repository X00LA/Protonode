# Protonode Roadmap

Protonode is a local, open tool for planning games and fictional worlds. Characters, mechanics, levels and story elements are nodes, and typed connections show how they depend on each other.

The milestones are in order, but have no fixed dates. Details may change as the project develops. Finished work is described in the [changelog](CHANGELOG.md).

| Milestone | Status |
|---|---|
| 1: Usable editor | Done |
| 2: Larger projects | Some parts finished early |
| 3: Team server | Planned |
| 4: AI assistance | Planned |
| 5: Plugins | Planned |

## Platforms

Protonode is a desktop app first. Platforms in order of priority:

1. **Windows:** main platform
2. **Linux:** second main platform, built and tested from Milestone 1 on
3. **macOS:** low priority, does not hold up a release

From Milestone 3 on, Protonode can also run on a server in the local network. Teams then use it together in the browser. The desktop app keeps working without a server.

## Technology

- **TypeScript** for all parts
- **React** and **React Flow** for the editor
- **Electron** for the desktop app
- **Node.js** for the team server

The structure of the code is described in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Milestone 1: Usable editor

Goal: plan a small game concept from start to finish in Protonode.

- [x] Canvas with pan, zoom and multi-select
- [x] Grid with optional snapping
- [x] Create, move and connect nodes by drag and drop
- [x] Node types: character, location, item, mechanic, level, story element, plus a generic node
- [x] Connections with type, direction and label (e.g. "requires", "unlocks", "is located in")
- [x] Node names in plain text, descriptions in plain text or Markdown
- [x] Tags and custom properties on nodes
- [x] Images on nodes
- [x] Undo and redo
- [x] Search across nodes and connections
- [x] Save and load projects in an open, text-based file format
- [x] [Documentation of the file format](docs/FILE_FORMAT.md)
- [x] Export as PNG and SVG
- [x] Builds for Windows and Linux
- [x] First release to download

Groundwork for the later server version:

- The editor runs in a browser and does not access files directly
- Loading and saving go through one interface, which can use local files or a server
- Every change is a small, separate operation (e.g. "move node", "change text"), which is also the basis for undo and version history

Requirements for the file format:

- Text-based, with stable IDs for nodes and connections
- Images stored as separate files
- A format version number, so that older projects can still be opened later

## Milestone 2: Larger projects

Goal: keep a concept with hundreds of nodes manageable.

- [ ] Custom node and connection types with their own fields
- [ ] Project templates for common game and worldbuilding setups
- [x] Status of nodes with colors, icons and automatic tags
- [ ] Filter by type, status, tag and property
- [ ] Groups and nested diagrams
- [ ] Version history with restore
- [ ] Share a project as a single file
- [ ] Import and export of further formats (e.g. JSON Canvas, Mermaid, Markdown)
- [x] Light and dark theme, color themes for nodes
- [x] Adjustable thickness of connections
- [ ] More options for the appearance of nodes
- [x] Interface in 15 languages
- [ ] More languages: Belarusian, Bulgarian, Greek, Hungarian, Lithuanian, Macedonian, Portuguese (European), Romanian, Serbo-Croatian, Slovene and Swedish
- [ ] Languages written from right to left
- [ ] Translations checked by native speakers
- [ ] Built-in help and an interactive tutorial with a sample project

## Milestone 3: Team server

Goal: a team works on the same project over the local network.

- [ ] Server version for Windows and Linux, used in the browser
- [ ] Shared projects, stored on the server
- [ ] Changes by others appear live
- [ ] Several people can edit a project at the same time, with clear rules for changes to the same node
- [ ] User accounts with read and write permissions per project
- [ ] Version history that shows who changed what
- [ ] Encrypted connections (HTTPS)
- [ ] Automatic backups
- [ ] Link to the source code of the running version, visible to all users (AGPL-3.0, section 13)
- [ ] Move projects between desktop app and server

## Milestone 4: AI assistance

Goal: help users to review and develop their concept. AI is optional, and Protonode stays fully usable without it.

- [ ] Support for local models and common online providers
- [ ] Find gaps and contradictions in a concept
- [ ] Suggest missing connections
- [ ] Draft node content from its connected nodes
- [ ] Show suggestions for review before anything is changed
- [ ] Show clearly which data is sent to an online provider

## Milestone 5: Plugins

Goal: let the community extend Protonode.

- [ ] Stable, documented plugin API
- [ ] Plugins for node types, import and export formats, tools and panels
- [ ] Permissions for file and network access
- [ ] Install, update and disable plugins inside the app
- [ ] Example plugins and a developer guide

## Later

- Visual comparison of two project versions
- Export for game engines

## Not planned for now

- Public cloud service
- Offline editing of server projects with later merging
- Integration of version control tools such as Git or SVN
