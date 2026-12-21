import { useEffect, useState } from "react";
import { useOutletContext, useSearchParams } from "react-router-dom";
import AlertMessage from "../components/auth/AlertMessage.jsx";
import FormField from "../components/auth/FormField.jsx";
import SubmitButton from "../components/auth/SubmitButton.jsx";
import AdminHeader from "../components/admin/AdminHeader.jsx";
import ConfirmDialog from "../components/admin/ConfirmDialog.jsx";
import { PlusIcon, TrashIcon } from "../components/admin/AdminIcons.jsx";
import { useAuthForm } from "../hooks/useAuthForm.js";
import { useConfirmDelete } from "../hooks/useConfirmDelete.js";
import { usePageTitle } from "../hooks/usePageTitle.js";
import { createOrder, deleteOrder, getOrders, updateOrderStatus } from "../services/orderService.js";
import { getMenuItems } from "../services/menuService.js";
import { getErrorMessage } from "../utils/errorMessages.js";
import { validateOrder } from "../utils/validation.js";
import { formatMoney, formatTimeAgo } from "../utils/format.js";
import { ORDER_STATUSES, ORDER_STATUS_LABELS, getOrderTotal } from "../utils/orders.js";

const PAGE_SIZE = 10;

// "Add New Order" from the dashboard opens this form (/admin/orders?new=1)
function NewOrderForm({ onCreated, onClose }) {
  const [menu, setMenu] = useState([]);
  const [lines, setLines] = useState([]);
  const [dishId, setDishId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");
  const { values, errors, handleChange, handleBlur, validateAll } = useAuthForm({ customerName: "" }, (formValues) =>
    validateOrder({ ...formValues, lines })
  );

  useEffect(() => {
    let ignore = false;
    getMenuItems({ limit: 100 })
      .then((data) => {
        if (ignore) return;
        const available = data.menu_items.filter((item) => item.is_available);
        setMenu(available);
        if (available.length > 0) setDishId(available[0]._id);
      })
      .catch((error) => {
        if (!ignore) setServerError(getErrorMessage(error, "menu"));
      });
    return () => {
      ignore = true;
    };
  }, []);

  function addLine() {
    const dish = menu.find((item) => item._id === dishId);
    if (!dish) return;
    const count = Math.min(20, Math.max(1, Number(quantity) || 1));
    const existing = lines.find((line) => line.name === dish.name);
    if (existing) {
      setLines(lines.map((line) => (line === existing ? { ...line, quantity: Math.min(20, line.quantity + count) } : line)));
    } else {
      setLines([...lines, { name: dish.name, quantity: count, price: dish.price }]);
    }
    setQuantity(1);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError("");
    if (!validateAll()) return;

    setLoading(true);
    try {
      const order = await createOrder({ customer_name: values.customerName.trim(), items: lines });
      onCreated(order);
    } catch (error) {
      setServerError(getErrorMessage(error, "orders"));
      setLoading(false);
    }
  }

  return (
    <section className="dash-card" aria-labelledby="new-order-heading">
      <div className="dash-card-head">
        <h2 id="new-order-heading">
          <PlusIcon size={22} /> New order
        </h2>
        <button type="button" className="btn-link" onClick={onClose}>
          Close
        </button>
      </div>

      <form className="order-form" onSubmit={handleSubmit} noValidate>
        <AlertMessage>{serverError}</AlertMessage>
        <FormField
          id="customerName"
          label="Customer name"
          autoComplete="off"
          maxLength={60}
          value={values.customerName}
          onChange={handleChange}
          onBlur={handleBlur}
          error={errors.customerName}
          disabled={loading}
        />

        <div className={errors.lines ? "field has-error" : "field"}>
          <span className="field-label">Dishes</span>
          <div className="line-picker">
            <label className="visually-hidden" htmlFor="lines">
              Dish
            </label>
            <select id="lines" className="field-select" value={dishId} onChange={(event) => setDishId(event.target.value)}>
              {menu.map((item) => (
                <option key={item._id} value={item._id}>
                  {item.name} – {formatMoney(item.price)}
                </option>
              ))}
            </select>
            <label className="visually-hidden" htmlFor="quantity">
              Quantity
            </label>
            <input
              id="quantity"
              className="field-input quantity-input"
              type="number"
              min="1"
              max="20"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
            />
            <button type="button" className="btn-small" onClick={addLine} disabled={!dishId || loading}>
              Add dish
            </button>
          </div>
          {errors.lines && <p className="field-error">{errors.lines}</p>}
        </div>

        {lines.length > 0 && (
          <ul className="order-lines">
            {lines.map((line) => (
              <li key={line.name}>
                <span>
                  {line.quantity} × {line.name}
                </span>
                <span>{formatMoney(line.price * line.quantity)}</span>
                <button
                  type="button"
                  className="icon-button is-danger"
                  aria-label={"Remove " + line.name}
                  onClick={() => setLines(lines.filter((item) => item !== line))}
                >
                  <TrashIcon size={16} />
                </button>
              </li>
            ))}
            <li className="order-lines-total">
              <span>Total</span>
              <strong>{formatMoney(getOrderTotal(lines))}</strong>
            </li>
          </ul>
        )}

        <SubmitButton loading={loading} loadingText="Placing order">
          Place order
        </SubmitButton>
      </form>
    </section>
  );
}

// Every order with search, a status filter, status changes and delete
export default function AdminOrdersPage() {
  usePageTitle("Orders");
  const { refreshCounts } = useOutletContext();
  const [searchParams, setSearchParams] = useSearchParams();
  const showForm = searchParams.get("new") === "1";

  const [filters, setFilters] = useState({ status: "", search: "", page: 1, limit: PAGE_SIZE, sort_order: "desc" });
  const [searchText, setSearchText] = useState("");
  const [reloadCount, setReloadCount] = useState(0);
  const [result, setResult] = useState({ orders: [], pagination: null, loadedKey: "" });
  const [loadError, setLoadError] = useState("");
  const [message, setMessage] = useState({ type: "", text: "" });
  const [busyId, setBusyId] = useState(null);

  const requestKey = JSON.stringify(filters) + reloadCount;
  const loading = result.loadedKey !== requestKey;

  useEffect(() => {
    let ignore = false;
    getOrders(filters)
      .then((data) => {
        if (ignore) return;
        setResult({ orders: data.orders, pagination: data.pagination, loadedKey: requestKey });
        setLoadError("");
      })
      .catch((error) => {
        if (ignore) return;
        setResult({ orders: [], pagination: null, loadedKey: requestKey });
        setLoadError(getErrorMessage(error, "orders"));
      });
    return () => {
      ignore = true;
    };
  }, [filters, requestKey]);

  function changeFilter(name, value) {
    setFilters({ ...filters, [name]: value, page: name === "page" ? value : 1 });
  }

  function handleSearch(event) {
    event.preventDefault();
    changeFilter("search", searchText.trim());
  }

  async function handleStatusChange(order, status) {
    setBusyId(order._id);
    setMessage({ type: "", text: "" });
    try {
      const updated = await updateOrderStatus(order._id, status);
      setResult({ ...result, orders: result.orders.map((item) => (item._id === updated._id ? updated : item)) });
      setMessage({ type: "success", text: `#${order.order_number} is now ${ORDER_STATUS_LABELS[status]}.` });
      refreshCounts();
    } catch (error) {
      setMessage({ type: "error", text: getErrorMessage(error, "orders") });
    }
    setBusyId(null);
  }

  function handleCreated(order) {
    setSearchParams({});
    setMessage({ type: "success", text: `Order #${order.order_number} for ${order.customer_name} was placed.` });
    setFilters({ ...filters, status: "", search: "", page: 1 });
    setSearchText("");
    setReloadCount(reloadCount + 1);
    refreshCounts();
  }

  const remove = useConfirmDelete(async (order) => {
    await deleteOrder(order._id);
    setMessage({ type: "success", text: `Order #${order.order_number} was deleted.` });
    // Go back a page if that was the last order on this one
    if (result.orders.length === 1 && filters.page > 1) changeFilter("page", filters.page - 1);
    else setReloadCount((count) => count + 1);
    refreshCounts();
  }, "orders");

  const pagination = result.pagination;

  return (
    <>
      <AdminHeader title="Orders" subtitle="Every order, newest first." sampleData />

      {showForm && <NewOrderForm onCreated={handleCreated} onClose={() => setSearchParams({})} />}

      <section className="dash-card" aria-label="Orders">
        <div className="toolbar">
          <form className="search-form" onSubmit={handleSearch} role="search">
            <label className="visually-hidden" htmlFor="order-search">
              Search by customer or order number
            </label>
            <input
              id="order-search"
              className="field-input"
              type="search"
              placeholder="Search customer or order #"
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
            />
            <button type="submit" className="btn-small">
              Search
            </button>
          </form>
          <label className="select-label">
            Status
            <select
              className="field-select"
              value={filters.status}
              onChange={(event) => changeFilter("status", event.target.value)}
            >
              <option value="">All orders</option>
              <option value="ACTIVE">In progress</option>
              {ORDER_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {ORDER_STATUS_LABELS[status]}
                </option>
              ))}
            </select>
          </label>
          {!showForm && (
            <button type="button" className="btn-accent" onClick={() => setSearchParams({ new: "1" })}>
              <PlusIcon size={18} /> New order
            </button>
          )}
        </div>

        <AlertMessage type={message.type}>{message.text}</AlertMessage>
        <AlertMessage>{loadError}</AlertMessage>

        <div className="table-wrap" aria-busy={loading}>
          <table className="orders-table is-full">
            <thead>
              <tr>
                <th scope="col">Order #</th>
                <th scope="col">Customer</th>
                <th scope="col">Items</th>
                <th scope="col">Total</th>
                <th scope="col">Status</th>
                <th scope="col">Time</th>
                <th scope="col">
                  <span className="visually-hidden">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {result.orders.map((order) => (
                <tr key={order._id} className={loading ? "is-stale" : ""}>
                  <td className="order-number">#{order.order_number}</td>
                  <td>{order.customer_name}</td>
                  <td className="muted" title={order.items.map((item) => item.quantity + " × " + item.name).join(", ")}>
                    {order.items.reduce((count, item) => count + item.quantity, 0)} items
                  </td>
                  <td>{formatMoney(order.total)}</td>
                  <td>
                    <label className="visually-hidden" htmlFor={"status-" + order._id}>
                      Status of order {order.order_number}
                    </label>
                    <select
                      id={"status-" + order._id}
                      className={"field-select status-select status-" + order.status.toLowerCase()}
                      value={order.status}
                      disabled={loading || busyId === order._id}
                      onChange={(event) => handleStatusChange(order, event.target.value)}
                    >
                      {ORDER_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {ORDER_STATUS_LABELS[status]}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="muted">{formatTimeAgo(order.createdAt)}</td>
                  <td className="actions-cell">
                    <button
                      type="button"
                      className="icon-button is-danger"
                      aria-label={"Delete order " + order.order_number}
                      title="Delete order"
                      onClick={() => remove.ask(order)}
                    >
                      <TrashIcon size={17} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {loading && result.orders.length === 0 && <p className="empty">Loading orders…</p>}
          {!loading && !loadError && result.orders.length === 0 && <p className="empty">No orders match these filters.</p>}
        </div>

        {pagination && pagination.total_pages > 1 && (
          <div className="pager">
            <span className="muted small">
              {pagination.total_orders} orders · page {pagination.current_page} of {pagination.total_pages}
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

      <ConfirmDialog
        open={remove.open}
        title="Delete this order?"
        message={
          remove.target &&
          `Order #${remove.target.order_number} for ${remove.target.customer_name} (${formatMoney(
            remove.target.total
          )}) will be removed. This can't be undone.`
        }
        busy={remove.busy}
        error={remove.error}
        onConfirm={remove.confirm}
        onCancel={remove.cancel}
      />
    </>
  );
}
