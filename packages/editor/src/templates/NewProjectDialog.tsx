import { createProject, type Project, type StoredProject } from "@protonode/core";
import { useEffect, useId, useState, type ReactNode } from "react";
import { Dialog } from "../dialog/Dialog.tsx";
import { useMessages } from "../i18n/messages.tsx";
import { TextField } from "../inspector/TextField.tsx";
import type { ProjectEditor } from "../state/useProjectEditor.ts";
import { BUILT_IN_TEMPLATES, createFromTemplate, type BuiltInTemplate } from "./builtInTemplates.ts";

export interface NewProjectDialogProps {
  editor: ProjectEditor;
  onClose(): void;
}

type Choice = "empty" | BuiltInTemplate | StoredProject;

/** Creates a project, empty or from a template, and manages the templates of the user. */
export function NewProjectDialog({ editor, onClose }: NewProjectDialogProps) {
  const messages = useMessages();
  const formId = useId();
  const [choice, setChoice] = useState<Choice>("empty");
  const [ownTemplates, setOwnTemplates] = useState<readonly StoredProject[]>([]);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);

  /** Changes the templates and shows the new list, or why it did not work. */
  const update = async (change?: () => Promise<void>) => {
    try {
      await change?.();
      setOwnTemplates(await editor.templates.list());
      setError(null);
    } catch (cause) {
      setError(messages.templates.failed(cause instanceof Error ? cause.message : String(cause)));
    }
  };
  useEffect(() => void update(), []);

  const template = (): { project: Project; location?: string } => {
    if (choice === "empty") return { project: createProject("") };
    if (typeof choice === "string") return { project: createFromTemplate(choice, messages.templateTexts) };
    return choice;
  };

  const create = () => {
    const { project, location } = template();
    return editor.create({ ...project, name: name.trim() || project.name }, location);
  };

  const remove = (template: StoredProject) => {
    if (!window.confirm(messages.templates.confirmRemove(template.project.name))) return;
    if (choice === template) setChoice("empty");
    void update(() => editor.templates.remove(template.location));
  };

  return (
    <Dialog
      title={messages.templates.title}
      isWide
      onClose={onClose}
      actions={(close) => (
        <>
          <button type="button" onClick={close}>
            {messages.export.cancel}
          </button>
          <button type="submit" form={formId} className="pn-primary">
            {messages.templates.create}
          </button>
        </>
      )}
    >
      <form
        id={formId}
        className="pn-template-form"
        onSubmit={(event) => {
          event.preventDefault();
          void create();
        }}
      >
        <TextField
          label={messages.project.name}
          value={name}
          placeholder={template().project.name || messages.project.unnamed}
          onChange={setName}
        />
        <div className="pn-choices">
          <TemplateChoice
            name={messages.templates.empty}
            hint={messages.templates.emptyHint}
            isChosen={choice === "empty"}
            onChoose={() => setChoice("empty")}
          />
          {BUILT_IN_TEMPLATES.map((template) => (
            <TemplateChoice
              key={template}
              {...messages.templateTexts.templates[template]}
              isChosen={choice === template}
              onChoose={() => setChoice(template)}
            />
          ))}
        </div>
        {ownTemplates.length > 0 && (
          <fieldset className="pn-field">
            <legend className="pn-field-label">{messages.templates.own}</legend>
            <div className="pn-choices">
              {ownTemplates.map((template) => {
                const { name, nodes, nodeTypes, connectionTypes } = template.project;
                return (
                  <TemplateChoice
                    key={template.location}
                    name={name}
                    hint={messages.templates.contents(nodes.length, nodeTypes.length + connectionTypes.length)}
                    isChosen={choice === template}
                    onChoose={() => setChoice(template)}
                  >
                    <button
                      type="button"
                      aria-label={messages.templates.remove(name)}
                      title={messages.templates.remove(name)}
                      onClick={() => remove(template)}
                    >
                      ×
                    </button>
                  </TemplateChoice>
                );
              })}
            </div>
          </fieldset>
        )}
      </form>
      <SaveAsTemplate
        project={editor.project}
        onSave={(project) => update(() => editor.templates.save(project))}
      />
      {error !== null && (
        <p className="pn-hint pn-field-error" role="alert">
          {error}
        </p>
      )}
    </Dialog>
  );
}

interface TemplateChoiceProps {
  name: string;
  hint: string;
  isChosen: boolean;
  onChoose(): void;
  /** Buttons for the template */
  children?: ReactNode;
}

function TemplateChoice({ name, hint, isChosen, onChoose, children }: TemplateChoiceProps) {
  return (
    <div className="pn-choice">
      <label className="pn-template">
        <input type="radio" name="template" checked={isChosen} onChange={onChoose} />
        <span>
          <strong>{name}</strong>
          <br />
          {hint}
        </span>
      </label>
      {children}
    </div>
  );
}

interface SaveAsTemplateProps {
  project: Project;
  onSave(project: Project): Promise<void>;
}

function SaveAsTemplate({ project, onSave }: SaveAsTemplateProps) {
  const messages = useMessages().templates;
  const [name, setName] = useState("");
  const [hasNodes, setHasNodes] = useState(true);
  const isEmpty = [project.nodes, project.nodeTypes, project.connectionTypes].every((list) => list.length === 0);
  if (isEmpty) return null;

  return (
    <form
      className="pn-save-template"
      onSubmit={(event) => {
        event.preventDefault();
        if (name.trim() === "") return;
        const contents = hasNodes ? project : { ...project, groups: [], nodes: [], connections: [] };
        void onSave({ ...contents, name: name.trim() });
        setName("");
      }}
    >
      <strong>{messages.saveTitle}</strong>
      <div className="pn-field-with-button">
        <TextField label={messages.name} value={name} onChange={setName} />
        <button type="submit" disabled={name.trim() === ""}>
          {messages.save}
        </button>
      </div>
      <label className="pn-check">
        <input
          type="checkbox"
          name="with-nodes"
          checked={hasNodes}
          onChange={(event) => setHasNodes(event.target.checked)}
        />
        <span>{messages.withNodes}</span>
      </label>
    </form>
  );
}
