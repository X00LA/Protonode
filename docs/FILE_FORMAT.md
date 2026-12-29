# File format

This page describes how Protonode stores projects, for everybody who wants to read, create or convert them with other programs.

**Current version: 3**

## Project folder

```
my-game/
  protonode.json    The project
  images/           Images of the nodes, only if there are any
```

`protonode.json` is a JSON file in UTF-8.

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
      "position": { "x": 400, "y": 200 }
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

All fields are required, except `stage` and `flags`. Empty texts, lists and objects are allowed. Protonode does not keep fields that are not described here when it saves a project.

## Project

| Field | Type | Meaning |
|---|---|---|
| `formatVersion` | Number | Version of this format |
| `id` | Text | ID of the project |
| `name` | Text | Name of the project |
| `nodeTypes` | List | Node types that users have added, see [Types](#types) |
| `connectionTypes` | List | Connection types that users have added, see [Types](#types) |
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
| `id` | Text | Unique among all nodes, never changes |
| `type` | Text | `generic`, `character`, `location`, `item`, `mechanic`, `level`, `story` or the ID of a node type of the project |
| `name` | Text | Name in plain text |
| `stage` | Text or `null` | `idea`, `considered`, `planned`, `approved` or `finished`. `null` or missing: no stage |
| `flags` | List of texts | Any of `bugged`, `needs-testing`, `needs-discussion` and `on-hold`. May be missing |
| `description` | Text | Description in Markdown |
| `tags` | List of texts | Tags. Those that Protonode shows for the stage and the flags are not included. |
| `properties` | Object with texts | Custom properties: the name of the property and its value |
| `images` | List of texts | File names of the images in the `images` folder. The canvas shows the first one. |
| `position` | Object | Top left corner of the node on the canvas: `x` grows to the right, `y` grows downwards |

## Connections

| Field | Type | Meaning |
|---|---|---|
| `id` | Text | Unique among all connections, never changes |
| `type` | Text | `related`, `requires`, `unlocks`, `located-in` or the ID of a connection type of the project |
| `label` | Text | Label. If it is empty, Protonode shows the name of the type. |
| `from` | Text | ID of the node where the connection starts |
| `to` | Text | ID of the node where the connection ends |

Both nodes have to exist in the project.

## IDs

Protonode creates IDs from 32 random characters (`0` to `9` and `a` to `f`). Other programs can use any text, as long as it is unique.

## Images

- The file name consists of 32 characters from `0` to `9` and `a` to `f`, and the extension `.png`, `.jpg`, `.gif` or `.webp`. Protonode rejects projects with other names.
- Each image belongs to one entry in `protonode.json`. When Protonode saves a project, it deletes files with such a name that the project no longer uses. Images that undo can still bring back are deleted later, when the project has been opened and saved again. All other files in the folder are kept.
- If an image file is missing, the project can still be opened.

## Versions

Protonode opens projects of all older versions and saves them in the current one. It rejects projects of newer versions.

| Version | Since | Changes |
|---|---|---|
| 1 | 0.1.0 | First version |
| 2 | 0.2.0 | Nodes have `images`, `stage` and `flags` |
| 3 | 0.3.0 | Projects have `nodeTypes` and `connectionTypes` |
