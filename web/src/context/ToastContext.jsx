import { useCallback, useState } from "react";
import { ToastContext } from "./toastContext.js";
import { AlertIcon, CheckIcon } from "../components/auth/Icons.jsx";

const SHOW_MS = 4000;
let nextId = 1;

// Short messages in the corner, e.g. "Kottu added to your basket".
// Use: const showToast = useToast(); showToast("Saved"); showToast("Oops", "error");
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((text, type = "success") => {
    const id = nextId++;
    // At most three at once, so they never cover the page
    setToasts((current) => [...current.slice(-2), { id, text, type }]);
    setTimeout(() => setToasts((current) => current.filter((toast) => toast.id !== id)), SHOW_MS);
  }, []);

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((toast) => (
          <p key={toast.id} className={"toast is-" + toast.type}>
            {toast.type === "error" ? <AlertIcon /> : <CheckIcon />}
            {toast.text}
          </p>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
