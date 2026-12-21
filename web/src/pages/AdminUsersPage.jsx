import { useEffect, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import AlertMessage from "../components/auth/AlertMessage.jsx";
import AdminHeader from "../components/admin/AdminHeader.jsx";
import Avatar from "../components/account/Avatar.jsx";
import StatusBadge from "../components/account/StatusBadge.jsx";
import { useAuth } from "../hooks/useAuth.js";
import { usePageTitle } from "../hooks/usePageTitle.js";
import {
  getUsers,
  updateUserRole,
  updateUserStatus,
  deleteUser,
} from "../services/userService.js";
import { isUserActive } from "../utils/account.js";
import { getErrorMessage } from "../utils/errorMessages.js";
import { ROLES, ROLE_LABELS } from "../utils/permissions.js";
import { formatDate } from "../utils/format.js";

const PAGE_SIZE = 10;

// Admin only (USER_MANAGE): GET /api/users with search, role filter,
// sorting and paging, plus changing a user's role, activating or
// deactivating an account and deleting a user.
export default function AdminUsersPage() {
  usePageTitle("Manage users");
  const { user: me } = useAuth();
  const location = useLocation();
  // "View Customers" on the dashboard links here with ?role=CUSTOMER
  const [searchParams] = useSearchParams();
  const roleFromLink = searchParams.get("role");

  const [filters, setFilters] = useState({
    search: "",
    role: ROLES.includes(roleFromLink) ? roleFromLink : "",
    sort_by: "createdAt",
    sort_order: "desc",
    page: 1,
    limit: PAGE_SIZE,
  });
  const [searchText, setSearchText] = useState("");
  const [reloadCount, setReloadCount] = useState(0);

  // `loadedKey` remembers which filters the current result belongs to,
  // so "loading" can be worked out instead of stored separately.
  const [result, setResult] = useState({ users: [], pagination: null, loadedKey: "" });
  const [loadError, setLoadError] = useState("");
  // The user detail page sends a message here after deleting someone
  const [message, setMessage] = useState({
    type: location.state && location.state.message ? "success" : "",
    text: (location.state && location.state.message) || "",
  });
  const [busyId, setBusyId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const requestKey = JSON.stringify(filters) + reloadCount;
  const loading = result.loadedKey !== requestKey;

  useEffect(() => {
    let ignore = false; // the filters changed again before this request finished

    getUsers(filters)
      .then((data) => {
        if (ignore) return;
        setResult({ users: data.users, pagination: data.pagination, loadedKey: requestKey });
        setLoadError("");
      })
      .catch((error) => {
        if (ignore) return;
        setResult({ users: [], pagination: null, loadedKey: requestKey });
        setLoadError(getErrorMessage(error, "admin"));
      });

    return () => {
      ignore = true;
    };
  }, [filters, requestKey]);

  function changeFilter(name, value) {
    // Any new filter starts again from page 1
    setFilters({ ...filters, [name]: value, page: name === "page" ? value : 1 });
  }

  function handleSearch(event) {
    event.preventDefault();
    changeFilter("search", searchText.trim());
  }

  function clearSearch() {
    setSearchText("");
    changeFilter("search", "");
  }

  async function handleRoleChange(user, role) {
    setBusyId(user._id);
    setMessage({ type: "", text: "" });
    try {
      const updated = await updateUserRole(user._id, role);
      setResult({
        ...result,
        users: result.users.map((u) => (u._id === updated._id ? updated : u)),
      });
      setMessage({ type: "success", text: `${updated.name} is now ${ROLE_LABELS[role]}.` });
    } catch (error) {
      setMessage({ type: "error", text: getErrorMessage(error, "admin") });
    }
    setBusyId(null);
  }

  async function handleStatusChange(user) {
    const makeActive = !isUserActive(user);
    setBusyId(user._id);
    setMessage({ type: "", text: "" });
    try {
      await updateUserStatus(user._id, makeActive);
      // The API only sends back a message, so update the row ourselves
      setResult({
        ...result,
        users: result.users.map((u) => (u._id === user._id ? { ...u, is_active: makeActive } : u)),
      });
      setMessage({
        type: "success",
        text: makeActive
          ? `${user.name} can use Orderly again.`
          : `${user.name} was deactivated and signed out everywhere.`,
      });
    } catch (error) {
      setMessage({ type: "error", text: getErrorMessage(error, "status") });
    }
    setBusyId(null);
  }

  async function handleDelete(user) {
    setBusyId(user._id);
    setMessage({ type: "", text: "" });
    try {
      await deleteUser(user._id);
      setMessage({ type: "success", text: `${user.name}'s account was deleted.` });
      setConfirmDeleteId(null);
      // Go back a page if we just deleted the last user on this page
      if (result.users.length === 1 && filters.page > 1) {
        changeFilter("page", filters.page - 1);
      } else {
        setReloadCount(reloadCount + 1);
      }
    } catch (error) {
      setMessage({ type: "error", text: getErrorMessage(error, "admin") });
    }
    setBusyId(null);
  }

  const pagination = result.pagination;

  return (
    <>
      <AdminHeader title="Customers & staff" subtitle="Every Orderly account: customers, staff and admins." />

      <section className="dash-card">
        <div className="toolbar">
          <form className="search-form" onSubmit={handleSearch} role="search">
            <label className="visually-hidden" htmlFor="user-search">
              Search by name or email
            </label>
            <input
              id="user-search"
              className="field-input"
              type="search"
              placeholder="Search name or email"
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
            />
            <button type="submit" className="btn-small">
              Search
            </button>
            {filters.search && (
              <button type="button" className="btn-link" onClick={clearSearch}>
                Clear
              </button>
            )}
          </form>

          <label className="select-label">
            Role
            <select
              className="field-select"
              value={filters.role}
              onChange={(event) => changeFilter("role", event.target.value)}
            >
              <option value="">All roles</option>
              {ROLES.map((role) => (
                <option key={role} value={role}>
                  {ROLE_LABELS[role]}
                </option>
              ))}
            </select>
          </label>

          <label className="select-label">
            Sort
            <select
              className="field-select"
              value={filters.sort_by + ":" + filters.sort_order}
              onChange={(event) => {
                const [sortBy, sortOrder] = event.target.value.split(":");
                setFilters({ ...filters, sort_by: sortBy, sort_order: sortOrder, page: 1 });
              }}
            >
              <option value="createdAt:desc">Newest first</option>
              <option value="createdAt:asc">Oldest first</option>
              <option value="name:asc">Name A–Z</option>
              <option value="name:desc">Name Z–A</option>
              <option value="email:asc">Email A–Z</option>
            </select>
          </label>
        </div>

        <AlertMessage type={message.type}>{message.text}</AlertMessage>
        <AlertMessage>{loadError}</AlertMessage>

        <div className="table-wrap" aria-busy={loading}>
          <table className="users-table">
            <thead>
              <tr>
                <th scope="col">User</th>
                <th scope="col">Role</th>
                <th scope="col">Status</th>
                <th scope="col">Joined</th>
                <th scope="col">
                  <span className="visually-hidden">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {result.users.map((user) => {
                const isMe = user._id === (me._id || me.id);
                const busy = busyId === user._id;
                return (
                  <tr key={user._id} className={loading ? "is-stale" : ""}>
                    <td>
                      <div className="user-cell">
                        <Avatar user={user} size={36} />
                        <div>
                          <strong>
                            <Link className="user-link" to={"/admin/users/" + user._id}>
                              {user.name}
                            </Link>{" "}
                            {isMe && <span className="muted small">(you)</span>}
                          </strong>
                          <span className="muted small">{user.email}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <label className="visually-hidden" htmlFor={"role-" + user._id}>
                        Role for {user.name}
                      </label>
                      <select
                        id={"role-" + user._id}
                        className="field-select"
                        value={user.role}
                        disabled={isMe || busy}
                        title={isMe ? "You can't change your own role" : undefined}
                        onChange={(event) => handleRoleChange(user, event.target.value)}
                      >
                        {ROLES.map((role) => (
                          <option key={role} value={role}>
                            {ROLE_LABELS[role]}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <div className="status-cell">
                        <StatusBadge active={isUserActive(user)} />
                        {!isMe && (
                          <button
                            type="button"
                            className="btn-link"
                            disabled={busy}
                            onClick={() => handleStatusChange(user)}
                          >
                            {isUserActive(user) ? "Deactivate" : "Activate"}
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="muted">{formatDate(user.createdAt)}</td>
                    <td className="actions-cell">
                      {isMe ? null : confirmDeleteId === user._id ? (
                        <span className="confirm">
                          Delete?
                          <button type="button" className="btn-danger" disabled={busy} onClick={() => handleDelete(user)}>
                            {busy ? "Deleting…" : "Yes, delete"}
                          </button>
                          <button type="button" className="btn-link" onClick={() => setConfirmDeleteId(null)}>
                            Cancel
                          </button>
                        </span>
                      ) : (
                        <button type="button" className="btn-link danger" onClick={() => setConfirmDeleteId(user._id)}>
                          Delete
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {loading && result.users.length === 0 && <p className="empty">Loading users…</p>}
          {!loading && !loadError && result.users.length === 0 && (
            <p className="empty">No users match these filters.</p>
          )}
        </div>

        {pagination && pagination.total_pages > 0 && (
          <div className="pager">
            <span className="muted small">
              {pagination.total_users} user{pagination.total_users === 1 ? "" : "s"} · page{" "}
              {pagination.current_page} of {pagination.total_pages}
            </span>
            <div>
              <button
                type="button"
                className="btn-small"
                disabled={loading || filters.page <= 1}
                onClick={() => changeFilter("page", filters.page - 1)}
              >
                ← Previous
              </button>
              <button
                type="button"
                className="btn-small"
                disabled={loading || filters.page >= pagination.total_pages}
                onClick={() => changeFilter("page", filters.page + 1)}
              >
                Next →
              </button>
            </div>
          </div>
        )}
      </section>
    </>
  );
}
