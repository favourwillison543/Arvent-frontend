"use client";

import Button from "./Button";
import { Modal } from "./Modal";

/**
 * The one way to ask "are you sure?".
 *
 * Destructive actions used to fall back on `window.confirm`, which can't carry
 * the product's type, blocks the whole page and reads differently in every
 * browser — and on `window.alert` for failures, which is a second, unrelated
 * thing to dismiss. Confirmations come through this dialog; failures come
 * through the toast stack (`AppToaster`).
 */
export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  onConfirm,
  onClose,
  busy = false,
  tone = "danger",
}: {
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
  /** The action is in flight; the dialog stays open and says so. */
  busy?: boolean;
  /** `danger` paints the action red, `default` paints it ink. */
  tone?: "danger" | "default";
}) {
  return (
    <Modal title={title} onClose={onClose}>
      <p className="text-sm leading-6 text-muted-foreground">{description}</p>
      <div className="mt-6 flex flex-col gap-3">
        <Button
          variant={tone === "danger" ? "destructive" : "primary"}
          fullWidth
          disabled={busy}
          onClick={onConfirm}
        >
          {busy ? "Working…" : confirmLabel}
        </Button>
        <Button variant="outline" fullWidth onClick={onClose}>
          Cancel
        </Button>
      </div>
    </Modal>
  );
}
