export default function LoadingScreen({ text = "Checking your session…" }) {
  return (
    <div className="loading-screen" role="status">
      <span className="spinner spinner-light" aria-hidden="true" />
      <span>{text}</span>
    </div>
  );
}
