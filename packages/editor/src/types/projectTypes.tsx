import { BUILT_IN_CONNECTION_TYPES, BUILT_IN_NODE_TYPES, type Project, type TypeField } from "@protonode/core";
import type { Messages } from "@protonode/i18n";
import { createContext, useContext, useMemo, type ReactNode } from "react";
import { useMessages } from "../i18n/messages.tsx";
import { builtInNodeColor } from "../settings/nodeColors.ts";

/** A built-in type or a type of the project, ready to be shown. */
export interface ShownNodeType {
  readonly id: string;
  readonly name: string;
  /** CSS value */
  readonly color: string;
  readonly fields: readonly TypeField[];
}

export interface ShownConnectionType {
  readonly id: string;
  readonly name: string;
  /** Built-in types have the standard color of connections. */
  readonly color: string | undefined;
}

export interface ShownTypes {
  readonly nodeTypes: ReadonlyMap<string, ShownNodeType>;
  readonly connectionTypes: ReadonlyMap<string, ShownConnectionType>;
  /** Names by ID, for lists and for the search */
  readonly nodeTypeNames: Readonly<Record<string, string>>;
  readonly connectionTypeNames: Readonly<Record<string, string>>;
}

const TypesContext = createContext<ShownTypes>({
  nodeTypes: new Map(),
  connectionTypes: new Map(),
  nodeTypeNames: {},
  connectionTypeNames: {},
});

export interface TypesProviderProps {
  project: Project;
  children: ReactNode;
}

export function TypesProvider({ project: { nodeTypes, connectionTypes }, children }: TypesProviderProps) {
  const messages = useMessages();
  const types = useMemo(
    () => collectTypes({ nodeTypes, connectionTypes }, messages),
    [nodeTypes, connectionTypes, messages],
  );
  return <TypesContext value={types}>{children}</TypesContext>;
}

/** All types that can be used in the open project. */
export function useTypes(): ShownTypes {
  return useContext(TypesContext);
}

function collectTypes(project: Pick<Project, "nodeTypes" | "connectionTypes">, messages: Messages): ShownTypes {
  const { unnamed } = messages.inspector;
  const nodeTypes: ShownNodeType[] = [
    ...BUILT_IN_NODE_TYPES.map((id) => ({
      id,
      name: messages.nodeTypes[id],
      color: builtInNodeColor(id),
      fields: [],
    })),
    ...project.nodeTypes.map((type) => ({ ...type, name: type.name || unnamed })),
  ];
  const connectionTypes: ShownConnectionType[] = [
    ...BUILT_IN_CONNECTION_TYPES.map((id) => ({ id, name: messages.connectionTypes[id], color: undefined })),
    ...project.connectionTypes.map((type) => ({ ...type, name: type.name || unnamed })),
  ];
  return {
    nodeTypes: byId(nodeTypes),
    connectionTypes: byId(connectionTypes),
    nodeTypeNames: namesById(nodeTypes),
    connectionTypeNames: namesById(connectionTypes),
  };
}

/** What is known about a property. If several types have a field with this name, their options are combined. */
export function fieldNamed(name: string, { nodeTypes }: ShownTypes): TypeField {
  const fields = [...nodeTypes.values()].flatMap((type) => type.fields.filter((field) => field.name === name));
  const field = fields.find(({ kind }) => kind !== "text");
  if (field?.kind !== "choice") return field ?? { name, kind: "text" };
  const options = fields.flatMap((other) => (other.kind === "choice" ? other.options : []));
  return { ...field, options: [...new Set(options)] };
}

function byId<T extends { readonly id: string }>(types: readonly T[]): Map<string, T> {
  return new Map(types.map((type) => [type.id, type]));
}

function namesById(types: readonly { readonly id: string; readonly name: string }[]): Record<string, string> {
  return Object.fromEntries(types.map(({ id, name }) => [id, name]));
}
