import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth.js";
import { usePageTitle } from "../hooks/usePageTitle.js";
import { hasPermission } from "../utils/permissions.js";
import RoleBadge from "../components/account/RoleBadge.jsx";
import { formatDate } from "../utils/format.js";

// Landing page after signing in. Menus, orders and tables will be added
// here by the other modules; for now it shows the account and quick links.
export default function HomePage() {
  usePageTitle("Home");
  const { user } = useAuth();
  const location = useLocation();

  const isNewAccount = Boolean(location.state && location.state.newAccount);
  const firstName = user.name.split(" ")[0];

  return (
    <main className="app-main">
      <p className="eyebrow reveal" style={{ "--d": 0 }}>
        <span className="eyebrow-dot" /> {isNewAccount ? "Account created" : "Signed in"}
      </p>
      <h1 className="display home-title">
        <span className="line">
          <span className="line-inner" style={{ "--d": 1 }}>
            {isNewAccount ? "Welcome," : "Welcome back,"}
          </span>
        </span>
        <span className="line">
          <em className="line-inner" style={{ "--d": 2 }}>{firstName}.</em>
        </span>
      </h1>
      <p className="home-intro reveal" style={{ "--d": 4 }}>
        Your table is set. Menus, table orders and live kitchen updates will appear here as the rest
        of Orderly comes online.
      </p>

      <section className="panel reveal" style={{ "--d": 5 }} aria-label="Your account">
        <h2 className="panel-title">Your account</h2>
        <dl className="details">
          <div>
            <dt>Name</dt>
            <dd>{user.name}</dd>
          </div>
          <div>
            <dt>Email</dt>
            <dd>{user.email}</dd>
          </div>
          <div>
            <dt>Role</dt>
            <dd>{user.role ? <RoleBadge role={user.role} /> : "—"}</dd>
          </div>
          <div>
            <dt>Member since</dt>
            <dd>{formatDate(user.createdAt)}</dd>
          </div>
        </dl>
        <div className="panel-actions">
          <Link className="btn-ghost" to="/profile">
            Edit profile
          </Link>
          {hasPermission(user.role, "USER_MANAGE") && (
            <Link className="btn-ghost" to="/admin/users">
              Manage users
            </Link>
          )}
        </div>
      </section>
    </main>
  );
}
