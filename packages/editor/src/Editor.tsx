import {
  diagramContents,
  diagramOfChange,
  diagramPath,
  type Appearance,
  type Project,
  type ProjectStorage,
} from "@protonode/core";
import { ReactFlowProvider, useReactFlow } from "@xyflow/react";
import { useEffect, useMemo, useState } from "react";
import { Canvas } from "./canvas/Canvas.tsx";
import { OpenDiagramContext } from "./diagrams/openDiagram.ts";
import { useReveal } from "./diagrams/useReveal.ts";
import "./editor.css";
import { ExportDialog } from "./export/ExportDialog.tsx";
import { useNodeFilter } from "./filter/useNodeFilter.ts";
import { useGrouping } from "./groups/useGrouping.ts";
import { EmptyProjectHint } from "./help/EmptyProjectHint.tsx";
import { HelpDialog } from "./help/HelpDialog.tsx";
import { Tour } from "./help/Tour.tsx";
import { MessagesProvider, systemLanguage, useMessages } from "./i18n/messages.tsx";
import { ImagesContext } from "./images/ProjectImage.tsx";
import { useProjectDrop } from "./import/useProjectDrop.ts";
import { Inspector } from "./inspector/Inspector.tsx";
import { SettingsDialog } from "./settings/SettingsDialog.tsx";
import { settingsStyle, useSettings, type Settings } from "./settings/useSettings.ts";
import { useProjectEditor, type ProjectEditor } from "./state/useProjectEditor.ts";
import { useShortcuts } from "./state/useShortcuts.ts";
import { NewProjectDialog } from "./templates/NewProjectDialog.tsx";
import { createSampleProject } from "./templates/sampleProject.ts";
import { NodePalette } from "./toolbar/NodePalette.tsx";
import { Toolbar } from "./toolbar/Toolbar.tsx";
import { TypesProvider, useTypes } from "./types/projectTypes.tsx";
import { TypesDialog } from "./types/TypesDialog.tsx";
import { VersionsDialog } from "./versions/VersionsDialog.tsx";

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
  const { templateTexts } = useMessages();
  // The introduction ends when another project is opened.
  const [tourProject, setTourProject] = useState<string | null>(null);
  const openSample = () => editor.create(createSampleProject(templateTexts));

  return (
    // A new key per project resets selection, filter and viewport when another project is opened.
    <ReactFlowProvider key={editor.project.id}>
      <TypesProvider project={editor.project}>
        <ImagesContext value={editor.images}>
          <ProjectView
            editor={editor}
            settings={settings}
            onSettingsChange={onSettingsChange}
            isTourOpen={tourProject === editor.project.id}
            onStartTour={async () => setTourProject(await openSample())}
            onEndTour={() => setTourProject(null)}
            onOpenSample={openSample}
          />
        </ImagesContext>
      </TypesProvider>
    </ReactFlowProvider>
  );
}

interface ProjectViewProps {
  editor: ProjectEditor;
  settings: Settings;
  onSettingsChange(changes: Partial<Settings>): void;
  isTourOpen: boolean;
  onStartTour(): void;
  onEndTour(): void;
  onOpenSample(): void;
}

function ProjectView(props: ProjectViewProps) {
  const { editor: projectEditor, settings, onSettingsChange } = props;
  const { isTourOpen, onStartTour, onEndTour, onOpenSample } = props;
  const { project } = projectEditor;
  const [chosenDiagram, openDiagram] = useState<string | null>(null);
  // The node of the diagram might have been deleted.
  const diagram = project.nodes.some(({ id }) => id === chosenDiagram) ? chosenDiagram : null;
  const contents = useMemo(() => diagramContents(project, diagram), [project, diagram]);
  const followChange = (after: Project) => {
    openDiagram(diagramOfChange(project, after, diagram));
    return after;
  };
  const editor: ProjectEditor = {
    ...projectEditor,
    undo: () => followChange(projectEditor.undo()),
    redo: () => followChange(projectEditor.redo()),
  };
  const filter = useNodeFilter(project);
  const reveal = useReveal(project, openDiagram, editor.change);
  const messages = useMessages();
  const projectName = project.name.trim() || messages.project.unnamed;
  useEffect(() => {
    // Also the title of the window
    document.title = `${projectName} – Protonode`;
  }, [projectName]);
  const { connectionTypes } = useTypes();
  const [chosenConnectionType, setConnectionType] = useState("related");
  // The chosen type might have been deleted.
  const connectionType = connectionTypes.has(chosenConnectionType) ? chosenConnectionType : "related";
  const [isNewOpen, setIsNewOpen] = useState(false);
  const [areTypesOpen, setAreTypesOpen] = useState(false);
  const [areVersionsOpen, setAreVersionsOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [areSettingsOpen, setAreSettingsOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const { getNodes } = useReactFlow();
  const isEmpty = [project.nodes, project.groups, project.nodeTypes, project.connectionTypes].every(
    (list) => list.length === 0,
  );
  const { addGroup, groupNodes } = useGrouping(contents, diagram, editor.change);
  useProjectDrop(editor.importFile);
  const openNew = () => setIsNewOpen(true);
  useShortcuts(editor, {
    onNew: openNew,
    onHelp: () => setIsHelpOpen(true),
    onGroup: () => groupNodes(getNodes().filter(({ selected }) => selected).map(({ id }) => id)),
  });

  return (
    <OpenDiagramContext value={openDiagram}>
      <Toolbar
        editor={editor}
        connectionType={connectionType}
        onConnectionTypeChange={setConnectionType}
        theme={settings.theme}
        onThemeChange={(theme) => onSettingsChange({ theme })}
        canExport={!isEmpty}
        onReveal={reveal}
        onNew={openNew}
        onOpenVersions={() => setAreVersionsOpen(true)}
        onOpenExport={() => setIsExportOpen(true)}
        onOpenSettings={() => setAreSettingsOpen(true)}
        onOpenHelp={() => setIsHelpOpen(true)}
      />
      {editor.error !== null && (
        <div className="pn-error" role="alert">
          {editor.error}
          <button type="button" onClick={editor.dismissError}>
            {messages.project.dismiss}
          </button>
        </div>
      )}
      {isTourOpen && <Tour project={project} diagram={diagram} onEnd={onEndTour} />}
      <div className="pn-workspace">
        <NodePalette
          project={contents}
          diagram={diagram}
          snapToGrid={settings.snapToGrid}
          onChange={editor.change}
          onAddGroup={addGroup}
          onEditTypes={() => setAreTypesOpen(true)}
        />
        <Canvas
          key={diagram}
          project={project}
          diagram={diagram}
          filter={filter}
          connectionType={connectionType}
          connectionWidth={settings.connectionWidth}
          snapToGrid={settings.snapToGrid}
          onChange={editor.change}
          onAddImages={editor.addImages}
        >
          {isEmpty && <EmptyProjectHint onStartTour={onStartTour} onOpenSample={onOpenSample} />}
        </Canvas>
        <Inspector
          project={project}
          diagram={diagram}
          onReveal={(id) => {
            const node = project.nodes.find((candidate) => candidate.id === id);
            if (node) reveal({ kind: "node", node });
          }}
          onChange={editor.change}
          onAddImages={editor.addImages}
          onGroupNodes={groupNodes}
        />
      </div>
      {isNewOpen && <NewProjectDialog editor={editor} onClose={() => setIsNewOpen(false)} />}
      {areTypesOpen && (
        <TypesDialog project={editor.project} onChange={editor.change} onClose={() => setAreTypesOpen(false)} />
      )}
      {areVersionsOpen && <VersionsDialog editor={projectEditor} onClose={() => setAreVersionsOpen(false)} />}
      {isExportOpen && (
        <ExportDialog
          editor={editor}
          projectName={projectName}
          diagram={diagram}
          diagramName={diagramPath(project, diagram).at(-1)?.name || projectName}
          isDiagramEmpty={contents.nodes.length + contents.groups.length === 0}
          onClose={() => setIsExportOpen(false)}
        />
      )}
      {areSettingsOpen && (
        <SettingsDialog
          settings={settings}
          onChange={onSettingsChange}
          onClose={() => setAreSettingsOpen(false)}
        />
      )}
      {isHelpOpen && (
        <HelpDialog onStartTour={onStartTour} onOpenSample={onOpenSample} onClose={() => setIsHelpOpen(false)} />
      )}
    </OpenDiagramContext>
  );
}
