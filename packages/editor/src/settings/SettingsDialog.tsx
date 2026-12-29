import { BUILT_IN_NODE_TYPES, LANGUAGES, THEMES } from "@protonode/core";
import { LANGUAGE_NAMES } from "@protonode/i18n";
import { Dialog } from "../dialog/Dialog.tsx";
import { systemLanguage, useMessages } from "../i18n/messages.tsx";
import { builtInNodeColor, NODE_COLOR_THEME_IDS, nodeColorVariables } from "./nodeColors.ts";
import { CONNECTION_WIDTH, type Settings } from "./useSettings.ts";

export interface SettingsDialogProps {
  settings: Settings;
  /** Changes apply immediately. */
  onChange(changes: Partial<Settings>): void;
  onClose(): void;
}

export function SettingsDialog({ settings, onChange, onClose }: SettingsDialogProps) {
  const messages = useMessages().settings;

  return (
    <Dialog
      title={messages.title}
      onClose={onClose}
      actions={(close) => (
        <button type="button" onClick={close}>
          {messages.close}
        </button>
      )}
    >
      <label className="pn-field">
        <span className="pn-field-label">{messages.language}</span>
        <select
          value={settings.language}
          onChange={(event) => onChange({ language: event.target.value as Settings["language"] })}
        >
          <option value="system">{messages.systemLanguage(LANGUAGE_NAMES[systemLanguage()])}</option>
          {LANGUAGES.map((language) => (
            <option key={language} value={language}>
              {LANGUAGE_NAMES[language]}
            </option>
          ))}
        </select>
      </label>

      <fieldset className="pn-field">
        <legend className="pn-field-label">{messages.theme}</legend>
        <div className="pn-choices pn-choices-short">
          {THEMES.map((theme) => (
            <label key={theme} className="pn-choice">
              <input
                type="radio"
                name="theme"
                value={theme}
                checked={settings.theme === theme}
                onChange={() => onChange({ theme })}
              />
              {messages.themes[theme]}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="pn-field">
        <legend className="pn-field-label">{messages.nodeColors}</legend>
        <div className="pn-choices">
          {NODE_COLOR_THEME_IDS.map((theme) => (
            <label key={theme} className="pn-choice" style={nodeColorVariables(theme)}>
              <input
                type="radio"
                name="nodeColors"
                value={theme}
                checked={settings.nodeColors === theme}
                onChange={() => onChange({ nodeColors: theme })}
              />
              {messages.nodeColorThemes[theme]}
              <span className="pn-swatches" aria-hidden="true">
                {BUILT_IN_NODE_TYPES.map((type) => (
                  <span key={type} style={{ background: builtInNodeColor(type) }} />
                ))}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="pn-field">
        <legend className="pn-field-label">{messages.canvas}</legend>
        <div className="pn-choices">
          <label className="pn-choice">
            <input
              type="checkbox"
              name="snapToGrid"
              checked={settings.snapToGrid}
              onChange={(event) => onChange({ snapToGrid: event.target.checked })}
            />
            {messages.snapToGrid}
          </label>
          <label className="pn-choice pn-choice-range">
            <span>{messages.connectionWidth}</span>
            <input
              type="range"
              name="connectionWidth"
              min={CONNECTION_WIDTH.min}
              max={CONNECTION_WIDTH.max}
              step={CONNECTION_WIDTH.step}
              value={settings.connectionWidth}
              onChange={(event) => onChange({ connectionWidth: event.target.valueAsNumber })}
            />
            <svg className="pn-connection-sample" width="40" height="12" aria-hidden="true">
              <line x1="0" y1="6" x2="40" y2="6" strokeWidth={settings.connectionWidth} />
            </svg>
          </label>
        </div>
      </fieldset>
    </Dialog>
  );
}
