import { LANGUAGES, parseNumber, parseProject, serializeProject } from "@protonode/core";
import { MESSAGES, type Messages } from "@protonode/i18n";
import { describe, expect, it } from "vitest";
import { BUILT_IN_TEMPLATES, createFromTemplate } from "../src/templates/builtInTemplates.ts";
import { createSampleProject } from "../src/templates/sampleProject.ts";

type Texts = Messages["templateTexts"];

const PROJECTS = [
  ...BUILT_IN_TEMPLATES.map((template) => ({
    name: template as string,
    create: (texts: Texts) => createFromTemplate(template, texts),
  })),
  { name: "sample", create: createSampleProject },
];

describe.each(LANGUAGES)("templates in %s", (language) => {
  it.each(PROJECTS)("$name is a valid project that uses all of its types", ({ create }) => {
    const project = create(MESSAGES[language].templateTexts);
    // Reading removes duplicate fields and options, which could come from two equal translations.
    expect(parseProject(serializeProject(project))).toEqual(project);
    for (const { id } of project.nodeTypes) expect(project.nodes.some(({ type }) => type === id)).toBe(true);
    for (const { id } of project.connectionTypes) {
      expect(project.connections.some(({ type }) => type === id)).toBe(true);
    }
  });

  it.each(PROJECTS)("$name only has values that fit their fields", ({ create }) => {
    const project = create(MESSAGES[language].templateTexts);
    for (const node of project.nodes) {
      const fields = project.nodeTypes.find(({ id }) => id === node.type)?.fields ?? [];
      for (const [name, value] of Object.entries(node.properties)) {
        const field = fields.find((candidate) => candidate.name === name);
        expect(field).toBeDefined();
        if (field?.kind === "number") expect(parseNumber(value)).not.toBeNull();
        if (field?.kind === "choice") expect(field.options).toContain(value);
      }
    }
  });
});
