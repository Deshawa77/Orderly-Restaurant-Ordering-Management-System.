import { useState } from "react";
import { getErrorMessage } from "../utils/errorMessages.js";

// State for one ConfirmDialog: which item is waiting to be deleted, whether
// the request is running, and the error if it failed.
//   const remove = useConfirmDelete((order) => deleteOrder(order._id), "orders");
//   remove.ask(order)  -> opens the dialog
//   remove.confirm()   -> runs the delete, closes the dialog when it worked
export function useConfirmDelete(deleteItem, errorAction) {
  const [target, setTarget] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function ask(item) {
    setError("");
    setTarget(item);
  }

  function cancel() {
    if (!busy) setTarget(null);
  }

  async function confirm() {
    setBusy(true);
    setError("");
    try {
      await deleteItem(target);
      setTarget(null);
    } catch (deleteError) {
      setError(getErrorMessage(deleteError, errorAction));
    }
    setBusy(false);
  }

  return { target, open: target !== null, busy, error, ask, cancel, confirm };
}
