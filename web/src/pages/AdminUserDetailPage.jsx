import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import AlertMessage from "../components/auth/AlertMessage.jsx";
import AdminHeader from "../components/admin/AdminHeader.jsx";
import Avatar from "../components/account/Avatar.jsx";
import RoleBadge from "../components/account/RoleBadge.jsx";
import StatusBadge from "../components/account/StatusBadge.jsx";
import { useAuth } from "../hooks/useAuth.js";
import { usePageTitle } from "../hooks/usePageTitle.js";
import {
  getUser,
  updateUserRole,
  updateUserStatus,
  deleteUser,
} from "../services/userService.js";
import { isUserActive } from "../utils/account.js";
import { getErrorMessage } from "../utils/errorMessages.js";
import { ROLES, ROLE_LABELS } from "../utils/permissions.js";
import { formatDate } from "../utils/format.js";

// Admin only (USER_MANAGE): GET /api/users/:id, then the same actions as
// the list (role, status, delete) for one account.
export default function AdminUserDetailPage() {
  usePageTitle("User details");
  const { id } = useParams();
  const { user: me } = useAuth();
  const navigate = useNavigate();

  // `loadedId` says which user `account` belongs to, so moving to another
  // user's page shows "loading" again without a separate flag
  const [result, setResult] = useState({ account: null, loadedId: "", error: "" });
  const [role, setRole] = useState("");
  const [message, setMessage] = useState({ type: "", text: "" });
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    let ignore = false;
    getUser(id)
      .then((account) => {
        if (ignore) return;
        // The API answers 200 { user: null } when nobody has this id
        setResult({ account, loadedId: id, error: account ? "" : "notfound" });
        if (account) setRole(account.role);
      })
      .catch((error) => {
        if (ignore) return;
        // 400 "Invalid user_id" means the id in the address isn't a real id
        const text = error.status === 400 ? "notfound" : getErrorMessage(error, "admin");
        setResult({ account: null, loadedId: id, error: text });
      });
    return () => {
      ignore = true;
    };
  }, [id]);

  const loading = result.loadedId !== id;
  const account = result.account;

  if (loading) {
    return (
      <>
        <AdminHeader title="User details" />
        <p className="empty">Loading user…</p>
      </>
    );
  }

  if (!account) {
    return (
      <section className="dash-card">
        <h1 className="page-title">User not found</h1>
        <p className="muted">
          {result.error === "notfound"
            ? "There's no account with this id. It may have been deleted."
            : result.error}
        </p>
        <div className="panel-actions">
          <Link className="btn-ghost" to="/admin/users">
            Back to users
          </Link>
        </div>
      </section>
    );
  }

  const isMe = account._id === (me._id || me.id);
  const active = isUserActive(account);

  async function handleSaveRole(event) {
    event.preventDefault();
    if (role === account.role) return;
    setBusy(true);
    setMessage({ type: "", text: "" });
    try {
      const updated = await updateUserRole(account._id, role);
      setResult({ ...result, account: { ...account, ...updated } });
      setMessage({ type: "success", text: `${account.name} is now ${ROLE_LABELS[role]}.` });
    } catch (error) {
      setMessage({ type: "error", text: getErrorMessage(error, "admin") });
    }
    setBusy(false);
  }

  async function handleStatusChange() {
    setBusy(true);
    setMessage({ type: "", text: "" });
    try {
      await updateUserStatus(account._id, !active);
      setResult({ ...result, account: { ...account, is_active: !active } });
      setMessage({
        type: "success",
        text: active ? "Account deactivated. They have been signed out everywhere." : "Account activated.",
      });
    } catch (error) {
      setMessage({ type: "error", text: getErrorMessage(error, "status") });
    }
    setBusy(false);
  }

  async function handleDelete() {
    setBusy(true);
    setMessage({ type: "", text: "" });
    try {
      await deleteUser(account._id);
      navigate("/admin/users", { state: { message: `${account.name}'s account was deleted.` } });
    } catch (error) {
      setMessage({ type: "error", text: getErrorMessage(error, "admin") });
      setBusy(false);
    }
  }

  return (
    <>
      <AdminHeader title="User details" subtitle="Role, status and account actions." />
      <Link className="back-link" to="/admin/users">
        ← All customers & staff
      </Link>

      <section className="dash-card" aria-labelledby="user-heading">
        <div className="profile-head">
          <Avatar user={account} size={64} />
          <div>
            <h2 id="user-heading" className="detail-name">
              {account.name} {isMe && <span className="muted small">(you)</span>}
            </h2>
            <p className="muted">{account.email}</p>
          </div>
        </div>

        <dl className="details">
          <div>
            <dt>Role</dt>
            <dd>
              <RoleBadge role={account.role} />
            </dd>
          </div>
          <div>
            <dt>Status</dt>
            <dd>
              <StatusBadge active={active} />
            </dd>
          </div>
          <div>
            <dt>Signs in with</dt>
            <dd>{account.google_id ? "Google" : "Email and password"}</dd>
          </div>
          <div>
            <dt>Email verified</dt>
            <dd>{account.email_verified ? "Yes" : "No"}</dd>
          </div>
          <div>
            <dt>Joined</dt>
            <dd>{formatDate(account.createdAt)}</dd>
          </div>
          <div>
            <dt>Last updated</dt>
            <dd>{formatDate(account.updatedAt)}</dd>
          </div>
        </dl>
      </section>

      <section className="dash-card" aria-labelledby="actions-heading">
        <h2 id="actions-heading" className="panel-title">
          Manage account
        </h2>
        <AlertMessage type={message.type}>{message.text}</AlertMessage>

        {isMe ? (
          <p className="muted">
            This is your own account. Another admin has to change your role or status, so you
            can't lock yourself out.
          </p>
        ) : (
          <div className="manage-grid">
            <form className="inline-form" onSubmit={handleSaveRole}>
              <label className="select-label">
                Role
                <select
                  className="field-select"
                  value={role}
                  disabled={busy}
                  onChange={(event) => setRole(event.target.value)}
                >
                  {ROLES.map((item) => (
                    <option key={item} value={item}>
                      {ROLE_LABELS[item]}
                    </option>
                  ))}
                </select>
              </label>
              <button type="submit" className="btn-small" disabled={busy || role === account.role}>
                Save role
              </button>
            </form>

            <div className="manage-row">
              <div>
                <strong>{active ? "Deactivate account" : "Activate account"}</strong>
                <span className="muted small">
                  {active
                    ? "Signs them out on every device."
                    : "Lets them sign in and order again."}
                </span>
              </div>
              <button type="button" className="btn-small" disabled={busy} onClick={handleStatusChange}>
                {active ? "Deactivate" : "Activate"}
              </button>
            </div>

            <div className="manage-row">
              <div>
                <strong>Delete account</strong>
                <span className="muted small">Removes the user and their sessions. This can't be undone.</span>
              </div>
              {confirmDelete ? (
                <span className="confirm">
                  <button type="button" className="btn-danger" disabled={busy} onClick={handleDelete}>
                    {busy ? "Deleting…" : "Yes, delete"}
                  </button>
                  <button type="button" className="btn-link" onClick={() => setConfirmDelete(false)}>
                    Cancel
                  </button>
                </span>
              ) : (
                <button type="button" className="btn-link danger" onClick={() => setConfirmDelete(true)}>
                  Delete
                </button>
              )}
            </div>
          </div>
        )}
      </section>
    </>
  );
}
