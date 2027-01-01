import { useState } from "react";
import AlertMessage from "../components/auth/AlertMessage.jsx";
import ConfirmDialog from "../components/admin/ConfirmDialog.jsx";
import { BagIcon, BikeIcon } from "../components/admin/AdminIcons.jsx";
import { useAuth } from "../hooks/useAuth.js";
import { useConfirmDelete } from "../hooks/useConfirmDelete.js";
import { useDeliveryEvents } from "../hooks/useDeliveryEvents.js";
import { useNow } from "../hooks/useNow.js";
import { usePageTitle } from "../hooks/usePageTitle.js";
import { useResource } from "../hooks/useResource.js";
import { getOrders, updateOrderStatus } from "../services/orderService.js";
import { getDeliveries } from "../services/deliveryService.js";
import { getErrorMessage } from "../utils/errorMessages.js";
import { formatTimeAgo } from "../utils/format.js";
import { canCancel, getOrderCode } from "../utils/orders.js";
import { hasPermission } from "../utils/permissions.js";

const COLUMNS = [
  { status: "PENDING", title: "New", action: "Confirm", next: "CONFIRMED" },
  { status: "CONFIRMED", title: "Confirmed", action: "Start cooking", next: "PREPARING" },
  { status: "PREPARING", title: "Cooking", action: "Food is ready", next: "READY" },
  { status: "READY", title: "Ready", action: "Collected", next: "DELIVERED" }, // pickup orders only
];
const LIMIT = 50;

// The orders of each column (longest waiting first) and the open deliveries,
// to show which rider is coming for which order
async function loadBoard() {
  const [assigned, ...pages] = await Promise.all([
    getDeliveries({ status: "ASSIGNED", limit: 100 }),
    ...COLUMNS.map((column) => getOrders({ status: column.status, limit: LIMIT, sort_order: "asc" })),
  ]);
  const riders = {};
  for (const delivery of assigned.deliveries) {
    if (delivery.order) riders[delivery.order._id] = delivery.rider?.name;
  }
  return {
    riders,
    columns: pages.map((page) => ({ orders: page.orders, total: page.pagination.total_orders })),
  };
}

function Ticket({ order, column, rider, canUpdate, busy, now, onMove, onCancel }) {
  const isPickup = order.order_type === "PICKUP";
  // The rider's "picked up" button moves delivery orders on from READY
  const waitsForRider = column.status === "READY" && !isPickup;

  return (
    <li className="kitchen-ticket">
      <div className="kitchen-ticket-head">
        <strong>{getOrderCode(order)}</strong>
        <span className="muted small">{formatTimeAgo(order.createdAt, now)}</span>
      </div>
      <p className="muted small kitchen-type">
        {isPickup ? <BagIcon size={15} /> : <BikeIcon size={15} />}
        {isPickup ? "Pickup" : "Delivery"} · {order.user?.name || "Deleted account"}
      </p>
      <ul>
        {order.items.map((item) => (
          <li key={item.menu_item}>
            <b>{item.quantity}</b> {item.name}
          </li>
        ))}
      </ul>
      {order.notes && <p className="kitchen-note">{order.notes}</p>}
      {!isPickup && column.status !== "PENDING" && (
        <p className="small kitchen-rider">{rider ? `${rider} is coming for it` : "No rider yet"}</p>
      )}
      {canUpdate && (
        <div className="kitchen-actions">
          {!waitsForRider && (
            <button type="button" className="btn-accent" disabled={busy} onClick={() => onMove(order, column.next)}>
              {column.action}
            </button>
          )}
          {canCancel(order) && (
            <button type="button" className="btn-link" disabled={busy} onClick={() => onCancel(order)}>
              Cancel
            </button>
          )}
        </div>
      )}
    </li>
  );
}

// The kitchen's board: every open order moves from left to right.
// Kitchen staff can move them; other staff can only look (the API decides).
export default function KitchenPage() {
  usePageTitle("Kitchen");
  const { user } = useAuth();
  const canUpdate = hasPermission(user.role, "ORDER_UPDATE_STATUS");
  const now = useNow();
  const board = useResource(loadBoard, "board", 8000);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");

  useDeliveryEvents((event) => {
    if (event.type !== "location") board.reload();
  });

  async function move(order, status) {
    setBusyId(order._id);
    setError("");
    try {
      await updateOrderStatus(order._id, status);
    } catch (moveError) {
      setError(getErrorMessage(moveError, "orders"));
    }
    await board.reload();
    setBusyId(null);
  }

  const cancel = useConfirmDelete(async (order) => {
    await updateOrderStatus(order._id, "CANCELLED");
    await board.reload();
  }, "orders");

  return (
    <main className="page is-full">
      <header className="page-head">
        <h1 className="page-title">Kitchen</h1>
        {!canUpdate && <p className="muted">View only. The kitchen moves the orders along.</p>}
      </header>
      {(error || board.error) && <AlertMessage>{error || getErrorMessage(board.error, "orders")}</AlertMessage>}

      <div className="kitchen-board" aria-busy={!board.data}>
        {COLUMNS.map((column, index) => {
          const { orders, total } = board.data?.columns[index] || { orders: [], total: 0 };
          return (
            <section key={column.status} className={"kitchen-column is-" + column.status.toLowerCase()}>
              <h2>
                {column.title} <span>{total}</span>
              </h2>
              <ul>
                {orders.map((order) => (
                  <Ticket
                    key={order._id}
                    order={order}
                    column={column}
                    rider={board.data.riders[order._id]}
                    canUpdate={canUpdate}
                    busy={busyId !== null}
                    now={now}
                    onMove={move}
                    onCancel={cancel.ask}
                  />
                ))}
              </ul>
              {board.data && orders.length === 0 && <p className="muted small kitchen-empty">Nothing here</p>}
              {total > orders.length && <p className="muted small">and {total - orders.length} more waiting</p>}
            </section>
          );
        })}
      </div>

      <ConfirmDialog
        open={cancel.open}
        title="Cancel this order?"
        message={cancel.target && `${getOrderCode(cancel.target)} won't be prepared. This can't be undone.`}
        confirmLabel="Yes, cancel it"
        busyLabel="Cancelling…"
        cancelLabel="Keep it"
        busy={cancel.busy}
        error={cancel.error}
        onConfirm={cancel.confirm}
        onCancel={cancel.cancel}
      />
    </main>
  );
}
