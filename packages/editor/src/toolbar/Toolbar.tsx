import type { SearchResult, Theme } from "@protonode/core";
import { useMessages } from "../i18n/messages.tsx";
import { SearchBox } from "../search/SearchBox.tsx";
import { ImportButton } from "../import/ImportButton.tsx";
import { useIsDark } from "../settings/useIsDark.ts";
import { useTypes } from "../types/projectTypes.tsx";
import type { ProjectEditor } from "../state/useProjectEditor.ts";

export interface ToolbarProps {
  editor: ProjectEditor;
  connectionType: string;
  onConnectionTypeChange(type: string): void;
  theme: Theme;
  onThemeChange(theme: Theme): void;
  /** The project contains something that can be exported. */
  canExport: boolean;
  onReveal(result: SearchResult): void;
  onNew(): void;
  onOpenVersions(): void;
  onOpenExport(): void;
  onOpenSettings(): void;
  onOpenHelp(): void;
}

export function Toolbar(props: ToolbarProps) {
  const { editor, connectionType, onConnectionTypeChange, theme, onThemeChange } = props;
  const { canExport, onReveal, onNew, onOpenVersions, onOpenExport, onOpenSettings, onOpenHelp } = props;
  const messages = useMessages();
  const { connectionTypeNames } = useTypes();

  return (
    <header className="pn-toolbar">
      <div className="pn-toolbar-group">
        <button type="button" aria-keyshortcuts="Control+N" onClick={onNew}>
          {messages.toolbar.new}
        </button>
        <button type="button" aria-keyshortcuts="Control+O" onClick={editor.open}>
          {messages.toolbar.open}
        </button>
        <button type="button" aria-keyshortcuts="Control+S" onClick={editor.save}>
          {messages.toolbar.save}
          {editor.hasUnsavedChanges && (
            <span
              className="pn-unsaved"
              role="img"
              aria-label={messages.toolbar.unsavedChanges}
              title={messages.toolbar.unsavedChanges}
            />
          )}
        </button>
        <button type="button" onClick={onOpenVersions}>
          {messages.versions.title}
        </button>
        <ImportButton onImport={editor.importFile} />
        <button type="button" onClick={onOpenExport} disabled={!canExport}>
          {messages.toolbar.export}
        </button>
      </div>
      <div className="pn-toolbar-group">
        <button
          type="button"
          className="pn-icon-button"
          aria-keyshortcuts="Control+Z"
          aria-label={messages.toolbar.undo}
          title={messages.toolbar.undo}
          onClick={editor.undo}
          disabled={!editor.canUndo}
        >
          <ToolbarIcon path="M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3" />
        </button>
        <button
          type="button"
          className="pn-icon-button"
          aria-keyshortcuts="Control+Y"
          aria-label={messages.toolbar.redo}
          title={messages.toolbar.redo}
          onClick={editor.redo}
          disabled={!editor.canRedo}
        >
          <ToolbarIcon path="M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3" />
        </button>
      </div>
      <label className="pn-toolbar-group">
        {messages.toolbar.newConnections}
        <select
          value={connectionType}
          onChange={(event) => onConnectionTypeChange(event.target.value)}
        >
          {Object.entries(connectionTypeNames).map(([type, name]) => (
            <option key={type} value={type}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <div className="pn-toolbar-group pn-toolbar-end">
        <SearchBox project={editor.project} onChoose={onReveal} />
        <ThemeSwitch theme={theme} onChange={onThemeChange} />
        <button
          type="button"
          className="pn-icon-button"
          aria-label={messages.toolbar.settings}
          title={messages.toolbar.settings}
          onClick={onOpenSettings}
        >
          <ToolbarIcon path="M3 6h10M17 6h4M3 12h4M11 12h10M3 18h10M17 18h4M17 6a2 2 0 1 1-4 0a2 2 0 1 1 4 0M11 12a2 2 0 1 1-4 0a2 2 0 1 1 4 0M17 18a2 2 0 1 1-4 0a2 2 0 1 1 4 0" />
        </button>
        <button
          type="button"
          className="pn-icon-button"
          aria-keyshortcuts="F1"
          aria-label={messages.help.title}
          title={messages.help.title}
          onClick={onOpenHelp}
        >
          <ToolbarIcon path="M9 9a3 3 0 1 1 4.5 2.6c-1 .6-1.5 1.2-1.5 2.4M12 17.5v.01M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z" />
        </button>
      </div>
    </header>
  );
}

function ToolbarIcon({ path }: { path: string }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path d={path} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ThemeSwitch({ theme, onChange }: { theme: Theme; onChange(theme: Theme): void }) {
  const messages = useMessages().toolbar;
  const isDark = useIsDark(theme);
  const label = isDark ? messages.useLightTheme : messages.useDarkTheme;

  return (
    <button
      type="button"
      className="pn-icon-button"
      aria-label={label}
      title={label}
      onClick={() => onChange(isDark ? "light" : "dark")}
    >
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        {isDark ? (
          <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M5 19l1.4-1.4M17.6 6.4L19 5" />
          </g>
        ) : (
          <path fill="currentColor" d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />
        )}
      </svg>
    </button>
  );
}
