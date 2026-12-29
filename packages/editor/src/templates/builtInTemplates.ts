import {
  createConnection,
  createConnectionType,
  createNode,
  createNodeType,
  createProject,
  type ConnectionType,
  type NodeType,
  type Project,
  type ProjectNode,
  type TypeField,
} from "@protonode/core";
import type { Messages } from "@protonode/i18n";

export const BUILT_IN_TEMPLATES = ["rpg", "world", "mechanics"] as const;

export type BuiltInTemplate = (typeof BUILT_IN_TEMPLATES)[number];

type Texts = Messages["templateTexts"];

/** Creates a project from a template, with texts in the given language. */
export function createFromTemplate(template: BuiltInTemplate, texts: Texts): Project {
  const contents = { rpg, world, mechanics }[template](texts);
  return { ...createProject(texts.templates[template].name), ...contents };
}

type Contents = Pick<Project, "nodeTypes" | "connectionTypes" | "nodes" | "connections">;

function rpg({ types, fields, options, connections, nodes }: Texts): Contents {
  const difficulty = choice(fields.difficulty, [options.easy, options.medium, options.hard]);
  const quest = nodeType(types.quest, "#d6457a", [text(fields.giver), number(fields.reward), difficulty]);
  const faction = nodeType(types.faction, "#5b63d3", [text(fields.leader), text(fields.goal)]);
  const belongsTo = connectionType(connections.belongsTo, "#5b63d3");
  const hostileTo = connectionType(connections.hostileTo, "#d92020");
  const offers = connectionType(connections.offers, "#2f9e8f");

  const hero = node("character", nodes.hero, 0, 80);
  const mentor = node("character", nodes.mentor, 0, 260);
  const guild = node(faction.id, nodes.guild, 300, 0, { [fields.leader]: nodes.mentor });
  const mainQuest = node(quest.id, nodes.mainQuest, 300, 140, {
    [fields.giver]: nodes.mentor,
    [fields.reward]: "500",
    [fields.difficulty]: options.hard,
  });
  const sideQuest = node(quest.id, nodes.sideQuest, 300, 280, {
    [fields.giver]: nodes.mentor,
    [fields.reward]: "50",
    [fields.difficulty]: options.easy,
  });
  const villain = node("character", nodes.villain, 600, 140);
  const village = node("location", nodes.village, 600, 320);
  const cult = node(faction.id, nodes.cult, 900, 60, { [fields.leader]: nodes.villain });
  const sword = node("item", nodes.sword, 900, 200);

  return {
    nodeTypes: [quest, faction],
    connectionTypes: [belongsTo, hostileTo, offers],
    nodes: [hero, mentor, guild, mainQuest, sideQuest, villain, village, cult, sword],
    connections: [
      createConnection(belongsTo.id, hero.id, guild.id),
      createConnection(offers.id, mentor.id, mainQuest.id),
      createConnection(offers.id, mentor.id, sideQuest.id),
      createConnection("related", mainQuest.id, villain.id),
      createConnection("located-in", sideQuest.id, village.id),
      createConnection("unlocks", sideQuest.id, sword.id),
      createConnection(belongsTo.id, villain.id, cult.id),
      createConnection(hostileTo.id, guild.id, cult.id),
    ],
  };
}

function world({ types, fields, options, connections, nodes }: Texts): Contents {
  const climate = choice(fields.climate, [options.cold, options.temperate, options.hot]);
  const region = nodeType(types.region, "#2f9e8f", [climate, number(fields.population)]);
  const people = nodeType(types.people, "#c77d0a", [text(fields.language), text(fields.leader)]);
  const event = nodeType(types.event, "#a34fc0", [number(fields.year), text(fields.consequences)]);
  const livesIn = connectionType(connections.livesIn, "#2f9e8f");
  const before = connectionType(connections.before, "#a34fc0");
  const hostileTo = connectionType(connections.hostileTo, "#d92020");

  const mountainPeople = node(people.id, nodes.mountainPeople, 0, 60);
  const seafarers = node(people.id, nodes.seafarers, 300, 140);
  const mountains = node(region.id, nodes.mountains, 300, 0, {
    [fields.climate]: options.cold,
    [fields.population]: "8000",
  });
  const coast = node(region.id, nodes.coast, 600, 140, {
    [fields.climate]: options.temperate,
    [fields.population]: "45000",
  });
  const greatWar = node(event.id, nodes.greatWar, 0, 300, { [fields.year]: "312" });
  const founding = node(event.id, nodes.founding, 300, 300, { [fields.year]: "340" });
  const capital = node("location", nodes.capital, 600, 300);

  return {
    nodeTypes: [region, people, event],
    connectionTypes: [livesIn, before, hostileTo],
    nodes: [mountainPeople, seafarers, mountains, coast, greatWar, founding, capital],
    connections: [
      createConnection(livesIn.id, mountainPeople.id, mountains.id),
      createConnection(livesIn.id, seafarers.id, coast.id),
      createConnection(hostileTo.id, mountainPeople.id, seafarers.id),
      createConnection(before.id, greatWar.id, founding.id),
      createConnection("related", founding.id, capital.id),
    ],
  };
}

function mechanics({ types, fields, connections, nodes }: Texts): Contents {
  const resource = nodeType(types.resource, "#c77d0a", [number(fields.startValue), number(fields.maximum)]);
  const ability = nodeType(types.ability, "#3a8fc7", [
    number(fields.cost),
    number(fields.damage),
    number(fields.cooldown),
  ]);
  const enemy = nodeType(types.enemy, "#d6457a", [number(fields.health), number(fields.damage)]);
  const costs = connectionType(connections.costs, "#c77d0a");
  const weakAgainst = connectionType(connections.weakAgainst, "#3a8fc7");
  const drops = connectionType(connections.drops, "#7a9a1f");

  const fight = node("mechanic", nodes.fight, 0, 140);
  const goblin = node(enemy.id, nodes.goblin, 280, 60, { [fields.health]: "30", [fields.damage]: "5" });
  const dragon = node(enemy.id, nodes.dragon, 280, 220, { [fields.health]: "400", [fields.damage]: "45" });
  const gold = node(resource.id, nodes.gold, 580, 0, { [fields.startValue]: "100", [fields.maximum]: "9999" });
  const fireball = node(ability.id, nodes.fireball, 580, 140, {
    [fields.cost]: "20",
    [fields.damage]: "35",
    [fields.cooldown]: "3",
  });
  const iceSpear = node(ability.id, nodes.iceSpear, 580, 280, {
    [fields.cost]: "35",
    [fields.damage]: "60",
    [fields.cooldown]: "6",
  });
  const energy = node(resource.id, nodes.energy, 860, 200, {
    [fields.startValue]: "100",
    [fields.maximum]: "100",
  });

  return {
    nodeTypes: [resource, ability, enemy],
    connectionTypes: [costs, weakAgainst, drops],
    nodes: [fight, goblin, dragon, gold, fireball, iceSpear, energy],
    connections: [
      createConnection("related", fight.id, goblin.id),
      createConnection("related", fight.id, dragon.id),
      createConnection(drops.id, goblin.id, gold.id),
      createConnection(weakAgainst.id, goblin.id, fireball.id),
      createConnection(weakAgainst.id, dragon.id, iceSpear.id),
      createConnection(costs.id, fireball.id, energy.id),
      createConnection(costs.id, iceSpear.id, energy.id),
    ],
  };
}

export function nodeType(name: string, color: string, fields: readonly TypeField[]): NodeType {
  return { ...createNodeType(color), name, fields };
}

export function connectionType(name: string, color: string): ConnectionType {
  return { ...createConnectionType(color), name };
}

export function text(name: string): TypeField {
  return { name, kind: "text" };
}

export function number(name: string): TypeField {
  return { name, kind: "number" };
}

export function choice(name: string, options: readonly string[]): TypeField {
  return { name, kind: "choice", options };
}

export function node(type: string, name: string, x: number, y: number, properties: Record<string, string> = {}): ProjectNode {
  return { ...createNode(type, name, { x, y }), properties };
}
