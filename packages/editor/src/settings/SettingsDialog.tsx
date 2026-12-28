import { LANGUAGES, NODE_TYPES, THEMES } from "@protonode/core";
import { LANGUAGE_NAMES } from "@protonode/i18n";
import { useEffect, useRef } from "react";
import { systemLanguage, useMessages } from "../i18n/messages.tsx";
import { NODE_COLOR_THEME_IDS, nodeColor, nodeColorVariables } from "./nodeColors.ts";
import { CONNECTION_WIDTH, type Settings } from "./useSettings.ts";

export interface SettingsDialogProps {
  settings: Settings;
  /** Changes apply immediately. */
  onChange(changes: Partial<Settings>): void;
  onClose(): void;
}

export function SettingsDialog({ settings, onChange, onClose }: SettingsDialogProps) {
  const messages = useMessages().settings;
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  return (
    // "nokey" keeps React Flow from deleting nodes while the dialog has the focus.
    <dialog ref={dialog} className="pn-settings nokey" aria-labelledby="pn-settings-title" onClose={onClose}>
      <h2 id="pn-settings-title">{messages.title}</h2>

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
                {NODE_TYPES.map((type) => (
                  <span key={type} style={{ background: nodeColor(type) }} />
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

      <button type="button" className="pn-settings-close" onClick={() => dialog.current?.close()}>
        {messages.close}
      </button>
    </dialog>
  );
}
