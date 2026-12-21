import { useEffect, useRef } from "react";
import { AlertIcon } from "../auth/Icons.jsx";

// "Are you sure?" box used by every Delete button on the admin pages.
// It uses the browser's <dialog> element: showModal() keeps keyboard focus
// inside the box, and Escape closes it.
export default function ConfirmDialog({ open, title, message, confirmLabel = "Delete", busy, error, onConfirm, onCancel }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  function handleCancel(event) {
    // Escape key: let React decide, so the state stays in step
    event.preventDefault();
    if (!busy) onCancel();
  }

  function handleBackdropClick(event) {
    if (event.target === dialogRef.current && !busy) onCancel();
  }

  return (
    <dialog
      ref={dialogRef}
      className="confirm-dialog"
      aria-labelledby="confirm-title"
      aria-describedby="confirm-message"
      onCancel={handleCancel}
      onClick={handleBackdropClick}
    >
      <div className="confirm-icon">
        <AlertIcon />
      </div>
      <h2 id="confirm-title">{title}</h2>
      <p id="confirm-message">{message}</p>
      {error && (
        <p className="confirm-error" role="alert">
          {error}
        </p>
      )}
      <div className="confirm-actions">
        <button type="button" className="btn-small" onClick={onCancel} disabled={busy} autoFocus>
          Cancel
        </button>
        <button type="button" className="btn-danger" onClick={onConfirm} disabled={busy}>
          {busy ? "Deleting…" : confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
