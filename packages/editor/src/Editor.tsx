import type { Appearance, ConnectionType, ProjectStorage } from "@protonode/core";
import { ReactFlowProvider } from "@xyflow/react";
import { useEffect, useState } from "react";
import { Canvas } from "./canvas/Canvas.tsx";
import "./editor.css";
import { ExportDialog } from "./export/ExportDialog.tsx";
import { MessagesProvider, systemLanguage, useMessages } from "./i18n/messages.tsx";
import { ImagesContext } from "./images/ProjectImage.tsx";
import { Inspector } from "./inspector/Inspector.tsx";
import { SettingsDialog } from "./settings/SettingsDialog.tsx";
import { settingsStyle, useSettings, type Settings } from "./settings/useSettings.ts";
import { useProjectEditor } from "./state/useProjectEditor.ts";
import { useShortcuts } from "./state/useShortcuts.ts";
import { NodePalette } from "./toolbar/NodePalette.tsx";
import { Toolbar } from "./toolbar/Toolbar.tsx";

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
  const messages = useMessages();
  const editor = useProjectEditor(storage);
  const [connectionType, setConnectionType] = useState<ConnectionType>("related");
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [areSettingsOpen, setAreSettingsOpen] = useState(false);
  useShortcuts(editor);

  return (
    // A new key per project resets selection and viewport when another project is opened.
    <ReactFlowProvider key={editor.project.id}>
      <Toolbar
        editor={editor}
        connectionType={connectionType}
        onConnectionTypeChange={setConnectionType}
        theme={settings.theme}
        onThemeChange={(theme) => onSettingsChange({ theme })}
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
      <ImagesContext value={editor.images}>
        <div className="pn-workspace">
          <NodePalette project={editor.project} snapToGrid={settings.snapToGrid} onChange={editor.change} />
          <Canvas
            project={editor.project}
            connectionType={connectionType}
            connectionWidth={settings.connectionWidth}
            snapToGrid={settings.snapToGrid}
            onChange={editor.change}
            onAddImages={editor.addImages}
          />
          <Inspector project={editor.project} onChange={editor.change} onAddImages={editor.addImages} />
        </div>
      </ImagesContext>
      {isExportOpen && <ExportDialog editor={editor} onClose={() => setIsExportOpen(false)} />}
      {areSettingsOpen && (
        <SettingsDialog
          settings={settings}
          onChange={onSettingsChange}
          onClose={() => setAreSettingsOpen(false)}
        />
      )}
    </ReactFlowProvider>
  );
}
