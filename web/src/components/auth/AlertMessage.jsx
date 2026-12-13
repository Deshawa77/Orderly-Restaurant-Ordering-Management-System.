import { AlertIcon, CheckIcon } from "./Icons.jsx";

// Banner for messages that aren't about one field (e.g. "Invalid email or password")
export default function AlertMessage({ type = "error", children }) {
  if (!children) return null;

  return (
    <div className={"alert alert-" + type} role={type === "error" ? "alert" : "status"}>
      <span className="alert-icon">{type === "error" ? <AlertIcon /> : <CheckIcon />}</span>
      <p>{children}</p>
    </div>
  );
}
