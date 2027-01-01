import { Link } from "react-router-dom";
import AdminHeader from "../components/admin/AdminHeader.jsx";
import Avatar from "../components/account/Avatar.jsx";
import RoleBadge from "../components/account/RoleBadge.jsx";
import { useAuth } from "../hooks/useAuth.js";
import { usePageTitle } from "../hooks/usePageTitle.js";
import { RESTAURANT } from "../config.js";
import { ADMIN_FEATURES } from "../utils/adminFeatures.js";

// Account shortcuts, the restaurant's location and what an admin can do
export default function AdminSettingsPage() {
  usePageTitle("Settings");
  const { user } = useAuth();

  return (
    <>
      <AdminHeader title="Settings" subtitle="Your account and the restaurant." />

      <div className="split-layout">
        <section className="dash-card" aria-labelledby="account-heading">
          <div className="dash-card-head">
            <h2 id="account-heading">Your account</h2>
          </div>
          <div className="profile-head">
            <Avatar user={user} size={56} />
            <div>
              <strong>{user.name}</strong>
              <p className="muted small">{user.email}</p>
              <RoleBadge role={user.role} />
            </div>
          </div>
          <div className="panel-actions">
            <Link className="btn-small" to="/profile">
              Edit profile & password
            </Link>
            <Link className="btn-small" to="/home">
              Customer view
            </Link>
          </div>
        </section>

        <section className="dash-card" aria-labelledby="place-heading">
          <div className="dash-card-head">
            <h2 id="place-heading">Restaurant location</h2>
          </div>
          <p>
            {RESTAURANT.address}{" "}
            <span className="muted">
              ({RESTAURANT.latitude}, {RESTAURANT.longitude})
            </span>
          </p>
          <p className="muted small settings-note">
            Riders pick up here. It is set in two files that must match: <code>RESTAURANT_*</code> in <code>api/.env</code>{" "}
            and <code>VITE_RESTAURANT_*</code> in <code>web/.env</code>.
          </p>
        </section>
      </div>

      <section className="dash-card" aria-labelledby="features-heading">
        <div className="dash-card-head">
          <h2 id="features-heading">Admin areas</h2>
        </div>
        <div className="table-wrap">
          <table className="orders-table is-full">
            <thead>
              <tr>
                <th scope="col">Area</th>
                <th scope="col">What it does</th>
                <th scope="col">Endpoints</th>
              </tr>
            </thead>
            <tbody>
              {ADMIN_FEATURES.map((feature) => (
                <tr key={feature.title}>
                  <td>
                    <Link to={feature.path}>{feature.title}</Link>
                  </td>
                  <td className="muted">{feature.description}</td>
                  <td>
                    <code>{feature.endpoints}</code>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
