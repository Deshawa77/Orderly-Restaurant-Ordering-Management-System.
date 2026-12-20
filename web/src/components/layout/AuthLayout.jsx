import { useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import logo from "../../assets/logo-mark.svg";
import "../../styles/auth.css";

// Text for the big headline on the left. It changes with the page.
const COPY = {
  login: {
    eyebrow: "Welcome back",
    title: "Your table,",
    accent: "right on time.",
    intro: "Sign in to order from your table, follow each dish from the kitchen to you, and pick up where you left off.",
    ticket: "Returning guest",
  },
  signup: {
    eyebrow: "First visit?",
    title: "Pull up a chair,",
    accent: "you're on the list.",
    intro: "Create a free account to browse the menu, send orders straight to the kitchen and keep track of every table.",
    ticket: "New guest",
  },
  forgot: {
    eyebrow: "Locked out?",
    title: "No problem,",
    accent: "we'll get you back in.",
    intro: "Enter the email you signed up with and we'll send you a link to choose a new password. The link works for 15 minutes.",
    ticket: "Password help",
  },
  reset: {
    eyebrow: "Almost there",
    title: "A fresh start,",
    accent: "new password.",
    intro: "Choose a new password for your account. You'll be signed out everywhere else, so only you can get in.",
    ticket: "New password",
  },
};

function getMode(pathname) {
  if (pathname.startsWith("/signup")) return "signup";
  if (pathname.startsWith("/forgot-password")) return "forgot";
  if (pathname.startsWith("/reset-password")) return "reset";
  return "login";
}

const STEPS = ["Order from your table", "Follow it live from the kitchen", "Pay and go - no waiting"];

const MARQUEE = ["Fresh from the pass", "Table-side ordering", "Live kitchen updates", "Every order in sync"];

// Shared frame for the Sign in and Sign up pages: brand panel on the left,
// an "order ticket" card with the form on the right.
export default function AuthLayout() {
  const location = useLocation();
  const mode = getMode(location.pathname);
  // Forgot / reset password pages show a "back" link instead of the tabs
  const showTabs = mode === "login" || mode === "signup";
  const copy = COPY[mode];

  // Printed on the ticket like a real kitchen docket
  const [time] = useState(() =>
    new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  );

  return (
    <div className="auth-page">
      <header className="brand-bar">
        <Link className="brand" to="/login" aria-label="Orderly home">
          <img src={logo} alt="" width="34" height="34" />
          <span>Orderly</span>
        </Link>
      </header>

      <section className="brand-panel" aria-label="About Orderly">
        {/* key={mode} remounts the block so the reveal animation plays again */}
        <div className="brand-copy" key={mode}>
          <p className="eyebrow reveal" style={{ "--d": 0 }}>
            <span className="eyebrow-dot" /> {copy.eyebrow}
          </p>
          <p className="display">
            <span className="line">
              <span className="line-inner" style={{ "--d": 1 }}>{copy.title}</span>
            </span>
            <span className="line">
              <em className="line-inner" style={{ "--d": 2 }}>{copy.accent}</em>
            </span>
          </p>
          <p className="brand-intro reveal" style={{ "--d": 4 }}>
            {copy.intro}
          </p>
          <ol className="steps reveal" style={{ "--d": 5 }}>
            {STEPS.map((step, i) => (
              <li key={step}>
                <span className="step-num">0{i + 1}</span>
                {step}
              </li>
            ))}
          </ol>
        </div>

        <div className="marquee" aria-hidden="true">
          <div className="marquee-track">
            {[...MARQUEE, ...MARQUEE].map((item, i) => (
              <span key={i}>
                {item} <b>✦</b>
              </span>
            ))}
          </div>
        </div>
      </section>

      <main className="auth-main">
        <div className="ticket">
          <div className="ticket-meta">
            <span>Orderly · {copy.ticket}</span>
            <span>{time}</span>
          </div>

          {showTabs ? (
            <nav className={"mode-switch is-" + mode} aria-label="Account">
              <span className="mode-indicator" aria-hidden="true" />
              <NavLink to="/login" state={location.state} replace>
                Sign in
              </NavLink>
              <NavLink to="/signup" state={location.state} replace>
                Create account
              </NavLink>
            </nav>
          ) : (
            <Link className="back-link" to="/login">
              ← Back to sign in
            </Link>
          )}

          <div className="ticket-tear" aria-hidden="true" />

          <Outlet />
        </div>

        <p className="security-note">
          Passwords are hashed with Argon2 on the server and never stored as plain text.
        </p>
      </main>
    </div>
  );
}
