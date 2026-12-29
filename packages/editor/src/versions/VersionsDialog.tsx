import { timeOfVersion, type Project, type ProjectVersion } from "@protonode/core";
import { useEffect, useState } from "react";
import { Dialog } from "../dialog/Dialog.tsx";
import { useLanguage, useMessages } from "../i18n/messages.tsx";
import { TextField } from "../inspector/TextField.tsx";
import type { ProjectEditor } from "../state/useProjectEditor.ts";
import { VersionDifferences } from "./VersionDifferences.tsx";

export interface VersionsDialogProps {
  editor: ProjectEditor;
  onClose(): void;
}

/** Shows earlier states of the project, and restores or names them. */
export function VersionsDialog({ editor, onClose }: VersionsDialogProps) {
  const messages = useMessages();
  const language = useLanguage();
  const { project, versions: storage } = editor;
  const [versions, setVersions] = useState<readonly ProjectVersion[] | null>(null);
  const [chosenId, setChosenId] = useState<string | null>(null);
  const [loaded, setLoaded] = useState<{ id: string; project: Project } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const chosen = versions?.find(({ id }) => id === chosenId);
  const loadedProject = loaded !== null && loaded.id === chosenId ? loaded.project : null;

  const showError = (cause: unknown) =>
    setError(messages.versions.failed(cause instanceof Error ? cause.message : String(cause)));

  const update = async (change?: () => Promise<void>) => {
    try {
      await change?.();
      const list = await storage.list();
      setVersions(list);
      setChosenId((current) => current ?? list[0]?.id ?? null);
      setError(null);
    } catch (cause) {
      showError(cause);
    }
  };
  useEffect(() => void update(), []);

  useEffect(() => {
    if (chosenId === null) return;
    let isCurrent = true;
    storage.load(chosenId).then(
      (version) => {
        if (!isCurrent) return;
        setLoaded({ id: chosenId, project: version });
        setError(null);
      },
      (cause: unknown) => isCurrent && showError(cause),
    );
    return () => {
      isCurrent = false;
    };
  }, [chosenId]);

  const restore = (version: Project) => {
    const { id: _id, ...contents } = version;
    editor.change([{ kind: "replaceContents", contents }]);
  };

  // With seconds, because a project might be saved several times in a minute.
  const format = new Intl.DateTimeFormat(language, { dateStyle: "medium", timeStyle: "medium" });

  return (
    <Dialog
      title={messages.versions.title}
      isWide={chosen !== undefined}
      onClose={onClose}
      actions={(close) => (
        <>
          <button type="button" onClick={close}>
            {messages.settings.close}
          </button>
          {chosen && (
            <button
              type="button"
              className="pn-primary"
              disabled={loadedProject === null}
              onClick={() => {
                if (loadedProject) restore(loadedProject);
                close();
              }}
            >
              {messages.versions.restore}
            </button>
          )}
        </>
      )}
    >
      <p className="pn-hint">{versions?.length === 0 ? messages.versions.empty : messages.versions.hint}</p>
      {chosen && (
        <div className="pn-versions">
          <fieldset className="pn-field pn-version-list">
            <legend className="pn-field-label">{messages.versions.list}</legend>
            {versions?.map(({ id, name }, index) => (
              <label key={id} className="pn-choice pn-version">
                <input type="radio" name="version" checked={id === chosenId} onChange={() => setChosenId(id)} />
                <span>
                  {name !== "" && (
                    <>
                      <strong>{name}</strong>
                      <br />
                    </>
                  )}
                  <time dateTime={timeOfVersion(id).toISOString()}>{format.format(timeOfVersion(id))}</time>
                  {index === 0 && <span className="pn-version-latest"> · {messages.versions.latest}</span>}
                </span>
              </label>
            ))}
          </fieldset>
          <div className="pn-version-details">
            <VersionName
              key={chosen.id}
              name={chosen.name}
              onSave={(name) => void update(() => storage.rename(chosen.id, name))}
            />
            {loadedProject && <VersionDifferences version={loadedProject} project={project} />}
            <p className="pn-hint">{messages.versions.restoreHint}</p>
          </div>
        </div>
      )}
      {error !== null && (
        <p className="pn-hint pn-field-error" role="alert">
          {error}
        </p>
      )}
    </Dialog>
  );
}

function VersionName({ name, onSave }: { name: string; onSave(name: string): void }) {
  const messages = useMessages().versions;
  const [text, setText] = useState(name);

  return (
    <form
      className="pn-version-name pn-field-with-button"
      onSubmit={(event) => {
        event.preventDefault();
        setText(text.trim());
        onSave(text.trim());
      }}
    >
      <TextField label={messages.name} value={text} onChange={setText} />
      <button type="submit" disabled={text.trim() === name}>
        {messages.saveName}
      </button>
    </form>
  );
}
