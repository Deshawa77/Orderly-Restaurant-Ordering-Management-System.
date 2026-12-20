export default function LoadingScreen() {
  return (
    <div className="loading-screen" role="status">
      <span className="spinner spinner-light" aria-hidden="true" />
      <span>Checking your session…</span>
    </div>
  );
}
