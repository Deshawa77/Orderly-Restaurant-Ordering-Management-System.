import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth.js";
import { usePageTitle } from "../hooks/usePageTitle.js";
import logo from "../assets/logo-mark.svg";
import "../styles/home.css";

// Landing page after signing in. For now it confirms who is logged in;
// the menu, orders and tables will be added here by the other modules.
export default function HomePage() {
  usePageTitle("Home");
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const isNewAccount = Boolean(location.state && location.state.newAccount);
  const firstName = user.name.split(" ")[0];
  const memberSince = new Date(user.createdAt).toLocaleDateString([], {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="home-page">
      <header className="home-bar">
        <span className="brand">
          <img src={logo} alt="" width="34" height="34" />
          <span>Orderly</span>
        </span>
        <button type="button" className="btn-ghost" onClick={handleLogout}>
          Sign out
        </button>
      </header>

      <main className="home-main">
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
          Your table is set. Menus, table orders and live kitchen updates will appear here as the
          rest of Orderly comes online.
        </p>

        <section className="account-card reveal" style={{ "--d": 5 }} aria-label="Your account">
          <h2>Your account</h2>
          <dl>
            <div>
              <dt>Name</dt>
              <dd>{user.name}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{user.email}</dd>
            </div>
            <div>
              <dt>Member since</dt>
              <dd>{memberSince}</dd>
            </div>
          </dl>
        </section>
      </main>
    </div>
  );
}
