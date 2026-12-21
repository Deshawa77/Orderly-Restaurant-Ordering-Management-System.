import { Link } from "react-router-dom";
import AdminHeader from "../components/admin/AdminHeader.jsx";
import Avatar from "../components/account/Avatar.jsx";
import RoleBadge from "../components/account/RoleBadge.jsx";
import { useAuth } from "../hooks/useAuth.js";
import { usePageTitle } from "../hooks/usePageTitle.js";
import { USE_SAMPLE_DATA } from "../config.js";
import { ADMIN_FEATURES } from "../utils/adminFeatures.js";

const SOURCE_LABELS = { api: "Live API", sample: "Sample data", none: "Not built yet" };

// Account shortcuts and where each admin area gets its data from
export default function AdminSettingsPage() {
  usePageTitle("Settings");
  const { user } = useAuth();

  return (
    <>
      <AdminHeader title="Settings" subtitle="Your account and how the dashboard gets its data." />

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

        <section className="dash-card" aria-labelledby="data-heading">
          <div className="dash-card-head">
            <h2 id="data-heading">Data source</h2>
          </div>
          <p className="muted">
            {USE_SAMPLE_DATA
              ? "Orders, sales and menu items use sample data because the API doesn't have those endpoints yet. Adding, editing and deleting work, but changes reset when the page reloads."
              : "Sample data is off: every page talks to the API."}
          </p>
          <p className="muted small settings-note">
            Switch with <code>VITE_USE_SAMPLE_DATA</code> in <code>web/.env</code> (true or false), then restart{" "}
            <code>npm run dev</code>.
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
                <th scope="col">Data</th>
              </tr>
            </thead>
            <tbody>
              {ADMIN_FEATURES.map((feature) => {
                const source = feature.source === "sample" && !USE_SAMPLE_DATA ? "api" : feature.source;
                return (
                  <tr key={feature.title}>
                    <td>{feature.path ? <Link to={feature.path}>{feature.title}</Link> : feature.title}</td>
                    <td className="muted">{feature.description}</td>
                    <td>
                      <code>{feature.endpoints}</code>
                    </td>
                    <td>
                      <span className={"source-pill source-" + source}>{SOURCE_LABELS[source]}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
