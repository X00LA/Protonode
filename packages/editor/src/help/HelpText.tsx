import type { Messages } from "@protonode/i18n";
import { Fragment } from "react";
import { useMessages } from "../i18n/messages.tsx";
import { splitHelpText, type HelpTextPart } from "./splitHelpText.ts";

/** A text of the help. Names of buttons and fields always are as they appear in the interface. */
export function HelpText({ text }: { text: string }) {
  const messages = useMessages();
  return splitHelpText(text).map((part, index) => <Fragment key={index}>{show(part, messages)}</Fragment>);
}

function show(part: HelpTextPart, messages: Messages) {
  switch (part.kind) {
    case "text":
      return part.text;
    case "label":
      return <strong>{labelAt(messages, part.path)}</strong>;
    case "keys":
      return <Keys keys={part.keys} />;
  }
}

export function Keys({ keys }: { keys: string }) {
  const names: Readonly<Record<string, string>> = useMessages().help.keys;
  return keys.split("+").map((key, index) => (
    <Fragment key={key}>
      {index > 0 && " + "}
      <kbd>{names[key] ?? key}</kbd>
    </Fragment>
  ));
}

function labelAt(messages: Messages, path: string): string {
  return String(path.split(".").reduce<unknown>((value, key) => (value as Record<string, unknown>)[key], messages));
}
