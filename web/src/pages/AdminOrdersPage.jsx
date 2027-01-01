import { Fragment, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import AlertMessage from "../components/auth/AlertMessage.jsx";
import Pager from "../components/common/Pager.jsx";
import AdminHeader from "../components/admin/AdminHeader.jsx";
import ConfirmDialog from "../components/admin/ConfirmDialog.jsx";
import OrderStatusBadge from "../components/admin/OrderStatusBadge.jsx";
import OrderSummary from "../components/shop/OrderSummary.jsx";
import { ChevronDownIcon } from "../components/admin/AdminIcons.jsx";
import { useConfirmDelete } from "../hooks/useConfirmDelete.js";
import { usePageTitle } from "../hooks/usePageTitle.js";
import { useResource } from "../hooks/useResource.js";
import { getOrders, updateOrderStatus } from "../services/orderService.js";
import { getErrorMessage } from "../utils/errorMessages.js";
import { formatMoney, formatTimeAgo } from "../utils/format.js";
import {
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  canCancel,
  countItems,
  getNextStatuses,
  getOrderCode,
  getStatusLabel,
} from "../utils/orders.js";

const START_FILTERS = {
  status: "",
  start_date: "",
  end_date: "",
  search: "",
  sort: "createdAt:desc",
  page: 1,
};

// The button text for each step ("Confirm" instead of "Confirmed")
const STEP_LABELS = {
  CONFIRMED: "Confirm",
  PREPARING: "Start cooking",
  READY: "Mark ready",
  OUT_FOR_DELIVERY: "Send out",
};

function getStepLabel(order, status) {
  if (status === "DELIVERED") return order.order_type === "PICKUP" ? "Collected" : "Delivered";
  return STEP_LABELS[status];
}

// Every order with filters, details and the next step for each one
export default function AdminOrdersPage() {
  usePageTitle("Orders");
  const { refreshCounts } = useOutletContext();
  const [filters, setFilters] = useState(START_FILTERS);
  const [searchText, setSearchText] = useState("");
  const [searchError, setSearchError] = useState("");
  const [openId, setOpenId] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [message, setMessage] = useState({ type: "", text: "" });

  const { data, error, loading, reload } = useResource(
    () => {
      const { sort, ...rest } = filters;
      const [sortBy, sortOrder] = sort.split(":");
      return getOrders({ ...rest, limit: 10, sort_by: sortBy, sort_order: sortOrder });
    },
    JSON.stringify(filters),
    15000
  );
  const orders = data?.orders || [];
  const datesSwapped = Boolean(filters.start_date && filters.end_date && filters.start_date > filters.end_date);

  function changeFilter(name, value) {
    setFilters({ ...filters, [name]: value, page: name === "page" ? value : 1 });
  }

  // The API can only look up a complete order id
  function handleSearch(event) {
    event.preventDefault();
    const search = searchText.trim();
    if (search && !/^[a-f\d]{24}$/i.test(search)) {
      setSearchError("Paste the full 24-character order ID (open an order to copy it).");
      return;
    }
    setSearchError("");
    changeFilter("search", search);
  }

  async function changeStatus(order, status) {
    setBusyId(order._id);
    setMessage({ type: "", text: "" });
    try {
      const updated = await updateOrderStatus(order._id, status);
      setMessage({ type: "success", text: `${getOrderCode(order)} is now ${getStatusLabel(updated).toLowerCase()}.` });
      refreshCounts();
    } catch (updateError) {
      setMessage({ type: "error", text: getErrorMessage(updateError, "orders") });
    }
    await reload();
    setBusyId(null);
  }

  const cancel = useConfirmDelete(async (order) => {
    await updateOrderStatus(order._id, "CANCELLED");
    setMessage({ type: "success", text: `${getOrderCode(order)} was cancelled.` });
    await reload();
    refreshCounts();
  }, "orders");

  return (
    <>
      <AdminHeader title="Orders" subtitle="Check new orders and move them along." />

      <section className="dash-card" aria-label="Orders">
        <div className="toolbar">
          <form className="search-form" onSubmit={handleSearch} role="search">
            <label className="visually-hidden" htmlFor="order-search">
              Find an order by its full ID
            </label>
            <input
              id="order-search"
              className="field-input"
              type="search"
              placeholder="Full order ID"
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
            />
            <button type="submit" className="btn-small">
              Find
            </button>
          </form>
          <label className="select-label">
            Status
            <select className="field-select" value={filters.status} onChange={(event) => changeFilter("status", event.target.value)}>
              <option value="">All</option>
              {ORDER_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {ORDER_STATUS_LABELS[status]}
                </option>
              ))}
            </select>
          </label>
          <label className="select-label">
            From
            <input
              type="date"
              className="field-select date-input"
              value={filters.start_date}
              max={filters.end_date || undefined}
              onChange={(event) => changeFilter("start_date", event.target.value)}
            />
          </label>
          <label className="select-label">
            To
            <input
              type="date"
              className="field-select date-input"
              value={filters.end_date}
              min={filters.start_date || undefined}
              onChange={(event) => changeFilter("end_date", event.target.value)}
            />
          </label>
          <label className="select-label">
            Sort
            <select className="field-select" value={filters.sort} onChange={(event) => changeFilter("sort", event.target.value)}>
              <option value="createdAt:desc">Newest first</option>
              <option value="createdAt:asc">Oldest first</option>
              <option value="total_amount:desc">Highest total</option>
              <option value="total_amount:asc">Lowest total</option>
            </select>
          </label>
        </div>

        {searchError && <AlertMessage>{searchError}</AlertMessage>}
        <AlertMessage type={message.type}>{message.text}</AlertMessage>
        {error && (
          <AlertMessage>
            {datesSwapped ? "The end date is before the start date." : getErrorMessage(error, "orders")}
          </AlertMessage>
        )}

        <div className="table-wrap" aria-busy={loading}>
          <table className="orders-table is-full">
            <thead>
              <tr>
                <th scope="col">Order</th>
                <th scope="col">Customer</th>
                <th scope="col">Type</th>
                <th scope="col">Items</th>
                <th scope="col">Total</th>
                <th scope="col">Status</th>
                <th scope="col">Placed</th>
                <th scope="col">Next step</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <Fragment key={order._id}>
                  <tr className={loading ? "is-stale" : ""}>
                    <td>
                      <button
                        type="button"
                        className="row-toggle"
                        aria-expanded={openId === order._id}
                        onClick={() => setOpenId(openId === order._id ? null : order._id)}
                      >
                        <ChevronDownIcon size={16} /> {getOrderCode(order)}
                      </button>
                    </td>
                    <td>{order.user?.name || "Deleted account"}</td>
                    <td className="muted">{order.order_type === "PICKUP" ? "Pickup" : "Delivery"}</td>
                    <td className="muted">{countItems(order.items)}</td>
                    <td>{formatMoney(order.total_amount)}</td>
                    <td>
                      <OrderStatusBadge order={order} />
                    </td>
                    <td className="muted">{formatTimeAgo(order.createdAt)}</td>
                    <td>
                      <span className="step-buttons">
                        {getNextStatuses(order)
                          .filter((status) => status !== "CANCELLED")
                          .map((status) => (
                            <button
                              key={status}
                              type="button"
                              className="btn-small"
                              disabled={busyId !== null}
                              onClick={() => changeStatus(order, status)}
                            >
                              {getStepLabel(order, status)}
                            </button>
                          ))}
                        {canCancel(order) && (
                          <button
                            type="button"
                            className="btn-link danger"
                            disabled={busyId !== null}
                            onClick={() => cancel.ask(order)}
                          >
                            Cancel
                          </button>
                        )}
                        {getNextStatuses(order).length === 0 && <span className="muted small">Finished</span>}
                      </span>
                    </td>
                  </tr>
                  {openId === order._id && (
                    <tr className="order-details-row">
                      <td colSpan={8}>
                        <div className="order-details">
                          <OrderSummary lines={order.items} total={order.total_amount} />
                          <dl>
                            <div>
                              <dt>Order ID</dt>
                              <dd>
                                <code>{order._id}</code>
                              </dd>
                            </div>
                            <div>
                              <dt>Email</dt>
                              <dd>{order.user?.email || "—"}</dd>
                            </div>
                            {order.delivery_address && (
                              <div>
                                <dt>Address</dt>
                                <dd>
                                  {[
                                    order.delivery_address.address,
                                    order.delivery_address.city,
                                    order.delivery_address.postal_code,
                                  ]
                                    .filter(Boolean)
                                    .join(", ")}
                                </dd>
                              </div>
                            )}
                            {order.notes && (
                              <div>
                                <dt>Note</dt>
                                <dd>{order.notes}</dd>
                              </div>
                            )}
                            {order.order_type === "DELIVERY" && (
                              <div>
                                <dt>Rider</dt>
                                <dd>
                                  <Link to="/admin/deliveries">Open deliveries</Link>
                                </dd>
                              </div>
                            )}
                          </dl>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
          {!data && !error && <p className="empty">Loading orders…</p>}
          {data && !loading && orders.length === 0 && <p className="empty">No orders match these filters.</p>}
        </div>

        <Pager
          pagination={data?.pagination}
          total={data?.pagination.total_orders}
          noun="orders"
          disabled={loading}
          onChange={(page) => changeFilter("page", page)}
        />
      </section>

      <ConfirmDialog
        open={cancel.open}
        title="Cancel this order?"
        message={
          cancel.target &&
          `${getOrderCode(cancel.target)} for ${cancel.target.user?.name || "a deleted account"} (${formatMoney(
            cancel.target.total_amount
          )}) won't be prepared. This can't be undone.`
        }
        confirmLabel="Yes, cancel it"
        busyLabel="Cancelling…"
        cancelLabel="Keep it"
        busy={cancel.busy}
        error={cancel.error}
        onConfirm={cancel.confirm}
        onCancel={cancel.cancel}
      />
    </>
  );
}
