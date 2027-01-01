import DispatchBoard from "../components/delivery/DispatchBoard.jsx";
import { usePageTitle } from "../hooks/usePageTitle.js";

// The dispatch board for staff and the kitchen
export default function DeliveriesPage() {
  usePageTitle("Deliveries");
  return (
    <main className="page is-full">
      <header className="page-head">
        <h1 className="page-title">Deliveries</h1>
      </header>
      <DispatchBoard />
    </main>
  );
}
