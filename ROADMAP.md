# Protonode Roadmap

Protonode is a local, open tool for planning games and fictional worlds. Characters, mechanics, levels and story elements are nodes, and typed connections show how they depend on each other.

The milestones are in order, but have no fixed dates. Details may change as the project develops. Finished work is described in the [changelog](CHANGELOG.md).

| Milestone | Status |
|---|---|
| 1: Usable editor | Done |
| 2: Larger projects | Some parts finished early |
| 3: Tables, files and formulas | Planned |
| 4: Team server | Planned |
| 5: Office programs and Google Docs | Planned |
| 6: AI assistance | Planned |
| 7: Plugins | Planned |

## Platforms

Protonode is a desktop app first. Platforms in order of priority:

1. **Windows:** main platform
2. **Linux:** second main platform, built and tested from Milestone 1 on
3. **macOS:** low priority, does not hold up a release

From Milestone 4 on, Protonode can also run on a server in the local network. Teams then use it together in the browser. The desktop app keeps working without a server.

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

- [x] Custom node types with their own names, colors and fields (text, number or choice)
- [x] Custom connection types with their own names and colors
- [x] Project templates for common game and worldbuilding setups
- [x] Save own projects as templates
- [ ] More templates to download, and import and export of templates
- [x] Status of nodes with colors, icons and automatic tags
- [x] Filter by type, status, tag and property
- [x] Groups of nodes that can be moved together and collapsed
- [x] Nested diagrams
- [x] Version history with restore
- [x] Share a project as a single file
- [x] Name for projects, shown in the title of the window
- [x] Import and export of JSON Canvas, Mermaid flowcharts and Markdown
- [ ] Import into the open project
- [x] Light and dark theme, color themes for nodes
- [x] Adjustable thickness of connections
- [ ] More options for the appearance of nodes
- [x] Interface in 15 languages
- [ ] More languages: Belarusian, Bulgarian, Greek, Hungarian, Lithuanian, Macedonian, Portuguese (European), Romanian, Serbo-Croatian, Slovene and Swedish
- [ ] Languages written from right to left
- [ ] Translations checked by native speakers
- [ ] Built-in help and an interactive tutorial with a sample project

## Milestone 3: Tables, files and formulas

Goal: keep everything that belongs to a concept in one place.

Tables:

- [ ] Tables in nodes, edited directly in Protonode
- [ ] Import and export of tables as CSV

Files:

- [ ] Attach files of any type to nodes, stored in the project folder
- [ ] View XML, JSON, Lua and other text files with syntax highlighting (scripts are only shown, never run)
- [ ] Edit text files in Protonode
- [ ] Open attached files in the program installed for them
- [ ] Search in tables and attached text files

Formulas:

- [ ] Mathematical formulas in descriptions, written in LaTeX
- [ ] Calculations with properties and table values, for example damage from strength and weapon
- [ ] Use values of connected nodes in calculations
- [ ] Show results on the node and update them when a value changes

## Milestone 4: Team server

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

## Milestone 5: Office programs and Google Docs

Goal: use existing documents and spreadsheets in a project, and take results back into them. All integrations are optional.

For OpenOffice, LibreOffice, Microsoft Office and OnlyOffice:

- [ ] Preview of documents and spreadsheets on nodes (ODT, ODS, DOCX, XLSX)
- [ ] Open documents in the installed program and show the changes after saving there
- [ ] Import tables and texts from documents into nodes
- [ ] Export a project or single nodes as a document or spreadsheet
- [ ] OnlyOffice: edit documents directly in the browser, together with the team server

For Google Docs and Google Sheets:

- [ ] Link documents from Google Drive to nodes and open them
- [ ] Import tables and texts from Google documents, and save to them
- [ ] Connect an account only on request, and show clearly which data is sent to Google

## Milestone 6: AI assistance

Goal: help users to review and develop their concept. AI is optional, and Protonode stays fully usable without it.

- [ ] Support for local models and common online providers
- [ ] Find gaps and contradictions in a concept
- [ ] Suggest missing connections
- [ ] Draft node content from its connected nodes
- [ ] Show suggestions for review before anything is changed
- [ ] Show clearly which data is sent to an online provider

## Milestone 7: Plugins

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
