import { useEffect, useId, useRef, type ReactNode } from "react";

export interface DialogProps {
  title: string;
  children: ReactNode;
  /** Buttons at the bottom. A button that closes the dialog calls `close`. */
  actions(close: () => void): ReactNode;
  /** For contents with several columns */
  isWide?: boolean;
  onClose(): void;
}

/** Dialog above the editor. It is open as long as it is rendered. */
export function Dialog({ title, children, actions, isWide = false, onClose }: DialogProps) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  return (
    // "nokey" keeps React Flow from deleting nodes while the dialog has the focus.
    <dialog
      ref={dialog}
      className={`pn-dialog nokey ${isWide ? "pn-dialog-wide" : ""}`}
      aria-labelledby={titleId}
      onClose={onClose}
    >
      <h2 id={titleId}>{title}</h2>
      {children}
      <div className="pn-dialog-actions">{actions(() => dialog.current?.close())}</div>
    </dialog>
  );
}
