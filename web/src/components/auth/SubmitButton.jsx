import { ArrowIcon } from "./Icons.jsx";

export default function SubmitButton({ loading, loadingText, children }) {
  return (
    <button type="submit" className="btn-primary" disabled={loading} aria-busy={loading}>
      <span className="btn-label">{loading ? loadingText : children}</span>
      {loading ? <span className="spinner" aria-hidden="true" /> : <ArrowIcon />}
    </button>
  );
}
