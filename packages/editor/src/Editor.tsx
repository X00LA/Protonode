import type { Appearance, ProjectStorage } from "@protonode/core";
import { ReactFlowProvider, useReactFlow } from "@xyflow/react";
import { useEffect, useState } from "react";
import { Canvas } from "./canvas/Canvas.tsx";
import "./editor.css";
import { ExportDialog } from "./export/ExportDialog.tsx";
import { useGrouping } from "./groups/useGrouping.ts";
import { MessagesProvider, systemLanguage, useMessages } from "./i18n/messages.tsx";
import { ImagesContext } from "./images/ProjectImage.tsx";
import { Inspector } from "./inspector/Inspector.tsx";
import { SettingsDialog } from "./settings/SettingsDialog.tsx";
import { settingsStyle, useSettings, type Settings } from "./settings/useSettings.ts";
import { useProjectEditor, type ProjectEditor } from "./state/useProjectEditor.ts";
import { useShortcuts } from "./state/useShortcuts.ts";
import { NewProjectDialog } from "./templates/NewProjectDialog.tsx";
import { NodePalette } from "./toolbar/NodePalette.tsx";
import { Toolbar } from "./toolbar/Toolbar.tsx";
import { TypesProvider, useTypes } from "./types/projectTypes.tsx";
import { TypesDialog } from "./types/TypesDialog.tsx";

export interface EditorProps {
  storage: ProjectStorage;
  /** Called at the start and after every change, so that the app around the editor can follow. */
  onAppearanceChange?(appearance: Appearance): void;
}

export function Editor({ storage, onAppearanceChange }: EditorProps) {
  const [settings, changeSettings] = useSettings();
  const { theme } = settings;
  const language = settings.language === "system" ? systemLanguage() : settings.language;

  useEffect(() => {
    document.documentElement.lang = language;
    onAppearanceChange?.({ language, theme });
  }, [language, theme, onAppearanceChange]);

  return (
    <MessagesProvider language={language}>
      <div
        className="pn-editor"
        data-theme={theme === "system" ? undefined : theme}
        style={settingsStyle(settings)}
      >
        <Workspace storage={storage} settings={settings} onSettingsChange={changeSettings} />
      </div>
    </MessagesProvider>
  );
}

interface WorkspaceProps {
  storage: ProjectStorage;
  settings: Settings;
  onSettingsChange(changes: Partial<Settings>): void;
}

function Workspace({ storage, settings, onSettingsChange }: WorkspaceProps) {
  const editor = useProjectEditor(storage);

  return (
    // A new key per project resets selection, filter and viewport when another project is opened.
    <ReactFlowProvider key={editor.project.id}>
      <TypesProvider project={editor.project}>
        <ImagesContext value={editor.images}>
          <ProjectView editor={editor} settings={settings} onSettingsChange={onSettingsChange} />
        </ImagesContext>
      </TypesProvider>
    </ReactFlowProvider>
  );
}

interface ProjectViewProps {
  editor: ProjectEditor;
  settings: Settings;
  onSettingsChange(changes: Partial<Settings>): void;
}

function ProjectView({ editor, settings, onSettingsChange }: ProjectViewProps) {
  const messages = useMessages();
  const { connectionTypes } = useTypes();
  const [chosenConnectionType, setConnectionType] = useState("related");
  // The chosen type might have been deleted.
  const connectionType = connectionTypes.has(chosenConnectionType) ? chosenConnectionType : "related";
  const [isNewOpen, setIsNewOpen] = useState(false);
  const [areTypesOpen, setAreTypesOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [areSettingsOpen, setAreSettingsOpen] = useState(false);
  const { getNodes } = useReactFlow();
  const { addGroup, groupNodes } = useGrouping(editor.project, editor.change);
  const openNew = () => setIsNewOpen(true);
  useShortcuts(editor, {
    onNew: openNew,
    onGroup: () => groupNodes(getNodes().filter(({ selected }) => selected).map(({ id }) => id)),
  });

  return (
    <>
      <Toolbar
        editor={editor}
        connectionType={connectionType}
        onConnectionTypeChange={setConnectionType}
        theme={settings.theme}
        onThemeChange={(theme) => onSettingsChange({ theme })}
        onNew={openNew}
        onOpenExport={() => setIsExportOpen(true)}
        onOpenSettings={() => setAreSettingsOpen(true)}
      />
      {editor.error !== null && (
        <div className="pn-error" role="alert">
          {editor.error}
          <button type="button" onClick={editor.dismissError}>
            {messages.project.dismiss}
          </button>
        </div>
      )}
      <div className="pn-workspace">
        <NodePalette
          project={editor.project}
          snapToGrid={settings.snapToGrid}
          onChange={editor.change}
          onAddGroup={addGroup}
          onEditTypes={() => setAreTypesOpen(true)}
        />
        <Canvas
          project={editor.project}
          connectionType={connectionType}
          connectionWidth={settings.connectionWidth}
          snapToGrid={settings.snapToGrid}
          onChange={editor.change}
          onAddImages={editor.addImages}
        />
        <Inspector
          project={editor.project}
          onChange={editor.change}
          onAddImages={editor.addImages}
          onGroupNodes={groupNodes}
        />
      </div>
      {isNewOpen && <NewProjectDialog editor={editor} onClose={() => setIsNewOpen(false)} />}
      {areTypesOpen && (
        <TypesDialog project={editor.project} onChange={editor.change} onClose={() => setAreTypesOpen(false)} />
      )}
      {isExportOpen && <ExportDialog editor={editor} onClose={() => setIsExportOpen(false)} />}
      {areSettingsOpen && (
        <SettingsDialog
          settings={settings}
          onChange={onSettingsChange}
          onClose={() => setAreSettingsOpen(false)}
        />
      )}
    </>
  );
}
