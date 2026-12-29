import {
  createConnection,
  createGroup,
  createProject,
  type NodeFlag,
  type NodeStage,
  type Project,
  type ProjectNode,
} from "@protonode/core";
import type { Messages } from "@protonode/i18n";
import { choice, connectionType, node, nodeType, number, text } from "./builtInTemplates.ts";

/** A small finished concept with groups, a nested diagram and statuses, also used by the introduction. */
export function createSampleProject(texts: Messages["templateTexts"]): Project {
  const { types, fields, options, connections, nodes, sample } = texts;
  const difficulty = choice(fields.difficulty, [options.easy, options.medium, options.hard]);
  const quest = nodeType(types.quest, "#d6457a", [text(fields.giver), number(fields.reward), difficulty]);
  const offers = connectionType(connections.offers, "#2f9e8f");
  const chapter = createGroup(sample.chapter, "#3a8fc7", { x: 240, y: 0 }, { width: 760, height: 180 });

  const hero = status(node("character", nodes.hero, -40, 60), "finished");
  const mentor = inside(chapter.id, status(node("character", nodes.mentor, 20, 60), "approved"));
  const sideQuest = inside(
    chapter.id,
    status(
      node(quest.id, nodes.sideQuest, 280, 60, {
        [fields.giver]: nodes.mentor,
        [fields.reward]: "50",
        [fields.difficulty]: options.easy,
      }),
      "finished",
      ["needs-testing"],
    ),
  );
  const village = inside(chapter.id, {
    ...status(node("location", nodes.village, 540, 60), "approved"),
    description: sample.villageText,
  });
  const mainQuest = {
    ...status(
      node(quest.id, nodes.mainQuest, 760, 260, {
        [fields.giver]: nodes.mentor,
        [fields.reward]: "500",
        [fields.difficulty]: options.hard,
      }),
      "planned",
      ["needs-discussion"],
    ),
    description: sample.mainQuestText,
  };
  const villain = status(node("character", nodes.villain, 1080, 260), "idea");
  const sword = status(node("item", nodes.sword, 1080, 60), "considered");

  const tavern = { ...node("location", sample.tavern, 0, 0), diagram: village.id };
  const smithy = { ...node("location", sample.smithy, 340, 100), diagram: village.id };

  return {
    ...createProject(sample.name),
    nodeTypes: [quest],
    connectionTypes: [offers],
    groups: [chapter],
    nodes: [hero, mentor, sideQuest, village, mainQuest, villain, sword, tavern, smithy],
    connections: [
      createConnection("related", hero.id, mentor.id),
      createConnection(offers.id, mentor.id, sideQuest.id),
      createConnection("located-in", sideQuest.id, village.id),
      createConnection("unlocks", sideQuest.id, mainQuest.id),
      createConnection("related", mainQuest.id, villain.id),
      // From inside of the village. The main diagram shows it at the village itself.
      createConnection("unlocks", smithy.id, sword.id),
      { ...createConnection("related", tavern.id, smithy.id), label: sample.tunnel },
    ],
  };
}

function status(node: ProjectNode, stage: NodeStage, flags: readonly NodeFlag[] = []): ProjectNode {
  return { ...node, stage, flags };
}

function inside(group: string, node: ProjectNode): ProjectNode {
  return { ...node, group };
}
