import AdminHeader from "../components/admin/AdminHeader.jsx";
import DispatchBoard from "../components/delivery/DispatchBoard.jsx";
import { usePageTitle } from "../hooks/usePageTitle.js";

// The same dispatch board inside the admin dashboard
export default function AdminDeliveriesPage() {
  usePageTitle("Deliveries");
  return (
    <>
      <AdminHeader title="Deliveries" subtitle="Follow every rider and hand out new deliveries." />
      <section className="dash-card" aria-label="Deliveries">
        <DispatchBoard />
      </section>
    </>
  );
}
