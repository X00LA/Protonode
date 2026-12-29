# File format

This page describes how Protonode stores projects, for everybody who wants to read, create or convert them with other programs.

**Current version: 3**

## Project folder

```
my-game/
  protonode.json    The project
  images/           Images of the nodes, only if there are any
  versions/         Earlier versions of the project
```

`protonode.json` is a JSON file in UTF-8.

## Project in a single file

To share a project, Protonode exports it as a file with the extension `.protonode` (since version 0.4.0). This is a normal ZIP archive with `protonode.json` and the folder `images`. Unpack it with any program to get a project folder.

Protonode also imports ZIP archives in which these files are inside a single folder. It ignores all other files in the archive. Images can have up to 20 MB, and all files together up to 1 GB when unpacked.

## Other formats

Only a Protonode file contains everything. These formats are for working with other programs, so do not use them as a backup.

| Format | Export | Import |
|---|---|---|
| [JSON Canvas](https://jsoncanvas.org) (`.canvas`) | The open diagram with positions, groups, connections and all texts | Texts, files and links become nodes. The first line of a text is the name, and files are only mentioned by their path |
| [Mermaid](https://mermaid.js.org) (`.mmd`) | The open diagram with names, groups and connections | Flowcharts. A node belongs to the innermost subgraph around it |
| Markdown (`.md`) | The whole project. Nodes inside of other nodes have lower headings | Every heading becomes a node, and headings below it are in its diagram. A single main heading is the name of the project |

Imported nodes have the general type, and connections are of the type "is related to" with their text as label. Protonode shows how many elements it had to leave out, for example connections to groups.

## Example

```json
{
  "formatVersion": 3,
  "id": "5b0c1f0e6d2a4c55a3b1f7d7f7a1c001",
  "name": "My game",
  "nodeTypes": [
    {
      "id": "5b0c1f0e6d2a4c55a3b1f7d7f7a1c006",
      "name": "Quest",
      "color": "#1f6fe0",
      "fields": [
        { "name": "Giver", "kind": "text" },
        { "name": "Reward", "kind": "number" },
        { "name": "Difficulty", "kind": "choice", "options": ["easy", "hard"] }
      ]
    }
  ],
  "connectionTypes": [
    {
      "id": "5b0c1f0e6d2a4c55a3b1f7d7f7a1c007",
      "name": "is guarded by",
      "color": "#d92020"
    }
  ],
  "groups": [
    {
      "id": "5b0c1f0e6d2a4c55a3b1f7d7f7a1c008",
      "name": "The north",
      "color": "#2f9e8f",
      "diagram": null,
      "position": { "x": 360, "y": 120 },
      "size": { "width": 240, "height": 180 },
      "isCollapsed": false
    }
  ],
  "nodes": [
    {
      "id": "5b0c1f0e6d2a4c55a3b1f7d7f7a1c002",
      "type": "character",
      "name": "Hero",
      "stage": "approved",
      "flags": ["needs-testing"],
      "description": "A **brave** knight from the north",
      "tags": ["main character"],
      "properties": { "Age": "32" },
      "images": ["5b0c1f0e6d2a4c55a3b1f7d7f7a1c003.png"],
      "diagram": null,
      "group": null,
      "position": { "x": 100, "y": 200 }
    },
    {
      "id": "5b0c1f0e6d2a4c55a3b1f7d7f7a1c004",
      "type": "location",
      "name": "Castle",
      "stage": null,
      "flags": [],
      "description": "",
      "tags": [],
      "properties": {},
      "images": [],
      "diagram": null,
      "group": "5b0c1f0e6d2a4c55a3b1f7d7f7a1c008",
      "position": { "x": 40, "y": 80 }
    }
  ],
  "connections": [
    {
      "id": "5b0c1f0e6d2a4c55a3b1f7d7f7a1c005",
      "type": "located-in",
      "label": "",
      "from": "5b0c1f0e6d2a4c55a3b1f7d7f7a1c002",
      "to": "5b0c1f0e6d2a4c55a3b1f7d7f7a1c004"
    }
  ]
}
```

All fields are required, except `groups`, `group`, `diagram`, `stage` and `flags`. Empty texts, lists and objects are allowed. Protonode does not keep fields that are not described here when it saves a project.

## Project

| Field | Type | Meaning |
|---|---|---|
| `formatVersion` | Number | Version of this format |
| `id` | Text | ID of the project |
| `name` | Text | Name of the project |
| `nodeTypes` | List | Node types that users have added, see [Types](#types) |
| `connectionTypes` | List | Connection types that users have added, see [Types](#types) |
| `groups` | List | See [Groups](#groups). May be missing |
| `nodes` | List | See [Nodes](#nodes) |
| `connections` | List | See [Connections](#connections) |

## Types

Every project has the built-in types that are listed under [Nodes](#nodes) and [Connections](#connections). These lists contain further ones:

| Field | Type | Meaning |
|---|---|---|
| `id` | Text | Unique among all node types or all connection types, never changes, and is not the name of a built-in type |
| `name` | Text | Name in plain text |
| `color` | Text | Color with six hexadecimal digits, such as `#1f6fe0` |
| `fields` | List | Only for node types: properties that Protonode offers for every node of this type |

Fields:

| Field | Type | Meaning |
|---|---|---|
| `name` | Text | Name of the property, unique within the type |
| `kind` | Text | `text`, `number` or `choice` |
| `options` | List of texts | Only for `choice`: the values to choose from |

The values are in the `properties` of the nodes, always as text. Numbers have a point as decimal separator, for example `"1.5"`. Protonode also opens projects with values that do not fit the kind of the field, and shows them to the user.

## Nodes

| Field | Type | Meaning |
|---|---|---|
| `id` | Text | Unique among all nodes and groups, never changes |
| `type` | Text | `generic`, `character`, `location`, `item`, `mechanic`, `level`, `story` or the ID of a node type of the project |
| `name` | Text | Name in plain text |
| `stage` | Text or `null` | `idea`, `considered`, `planned`, `approved` or `finished`. `null` or missing: no stage |
| `flags` | List of texts | Any of `bugged`, `needs-testing`, `needs-discussion` and `on-hold`. May be missing |
| `description` | Text | Description in Markdown |
| `tags` | List of texts | Tags. Those that Protonode shows for the stage and the flags are not included. |
| `properties` | Object with texts | Custom properties: the name of the property and its value |
| `images` | List of texts | File names of the images in the `images` folder. The canvas shows the first one. |
| `diagram` | Text or `null` | ID of the node whose diagram contains this node, see [Diagrams](#diagrams). `null` or missing: main diagram |
| `group` | Text or `null` | ID of the group that contains the node. It has to be in the same diagram. `null` or missing: no group |
| `position` | Object | Top left corner of the node: `x` grows to the right, `y` grows downwards. For nodes in a group, the distance from the top left corner of the group; for all others, the position on the canvas |

## Groups

A group is a frame with a name. It contains the nodes that have its ID as `group`.

| Field | Type | Meaning |
|---|---|---|
| `id` | Text | Unique among all nodes and groups, never changes |
| `name` | Text | Name in plain text |
| `color` | Text | Color with six hexadecimal digits, such as `#1f6fe0` |
| `diagram` | Text or `null` | ID of the node whose diagram contains this group. `null` or missing: main diagram |
| `position` | Object | Top left corner of the frame on the canvas: `x` and `y` |
| `size` | Object | `width` and `height` of the frame, also while the group is collapsed |
| `isCollapsed` | `true` or `false` | Whether Protonode shows only a small box instead of the frame and its nodes |

Later groups in the list are on top of earlier ones. Groups cannot contain other groups.

## Diagrams

Every node can have its own diagram, for example a city with its districts. There is no list of diagrams: a diagram consists of all nodes and groups with the ID of the outer node as `diagram`. Each one has its own canvas with its own positions. Everything else is in the main diagram.

A node cannot be in its own diagram, not even indirectly.

## Connections

| Field | Type | Meaning |
|---|---|---|
| `id` | Text | Unique among all connections, never changes |
| `type` | Text | `related`, `requires`, `unlocks`, `located-in` or the ID of a connection type of the project |
| `label` | Text | Label. If it is empty, Protonode shows the name of the type. |
| `from` | Text | ID of the node where the connection starts |
| `to` | Text | ID of the node where the connection ends |

Both nodes have to exist in the project. They can be in different diagrams. An outer diagram then shows the connection at the node whose diagram contains the end.

## IDs

Protonode creates IDs from 32 random characters (`0` to `9` and `a` to `f`). Other programs can use any text, as long as it is unique.

## Images

- The file name consists of 32 characters from `0` to `9` and `a` to `f`, and the extension `.png`, `.jpg`, `.gif` or `.webp`. Protonode rejects projects with other names.
- Each image belongs to one entry in `protonode.json`. When Protonode saves a project, it deletes files with such a name that neither the project nor one of its earlier versions uses. Images that undo can still bring back are deleted later, when the project has been opened and saved again. All other files in the folder are kept.
- If an image file is missing, the project can still be opened.

## Earlier versions of a project

Since version 0.4.0, Protonode keeps the project in the folder `versions` every time it is saved with changes. Other programs can ignore this folder.

- `2026-12-29T13-05-07-123Z.json` is a complete project file. The name is the time of saving in UTC.
- `2026-12-29T13-05-07-123Z.txt` contains the name of this version as text in UTF-8, only if it has one.

Protonode always keeps versions with a name and the latest 20. Of the others, it keeps the last one of every hour for one day, the last one of every day for 30 days, and the last one of every month. When another project replaces the one in the folder, the versions of the former project are deleted.

To go back to a version without Protonode, copy its file over `protonode.json`. The folder can be deleted at any time, for example before you share a project.

## Versions of the format

Protonode opens projects of all older versions and saves them in the current one. It rejects projects of newer versions.

| Version | Since | Changes |
|---|---|---|
| 1 | 0.1.0 | First version |
| 2 | 0.2.0 | Nodes have `images`, `stage` and `flags` |
| 3 | 0.3.0 | Projects have `nodeTypes`, `connectionTypes` and `groups`, nodes have `group` and `diagram` |
