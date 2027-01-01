import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import AlertMessage from "../components/auth/AlertMessage.jsx";
import Avatar from "../components/account/Avatar.jsx";
import ConfirmDialog from "../components/admin/ConfirmDialog.jsx";
import OrderStatusBadge from "../components/admin/OrderStatusBadge.jsx";
import DeliveryMap from "../components/map/DeliveryMap.jsx";
import LocationPicker from "../components/map/LocationPicker.jsx";
import OrderProgress from "../components/shop/OrderProgress.jsx";
import OrderSummary from "../components/shop/OrderSummary.jsx";
import { useConfirmDelete } from "../hooks/useConfirmDelete.js";
import { useDeliveryEvents } from "../hooks/useDeliveryEvents.js";
import { useNow } from "../hooks/useNow.js";
import { usePageTitle } from "../hooks/usePageTitle.js";
import { useResource } from "../hooks/useResource.js";
import { useToast } from "../hooks/useToast.js";
import { cancelMyOrder, getOrder } from "../services/orderService.js";
import { createDelivery, getOrderDelivery } from "../services/deliveryService.js";
import { applyDeliveryEvent, getDeliveryHeadline, isOpenDelivery } from "../utils/delivery.js";
import { getErrorMessage } from "../utils/errorMessages.js";
import { formatTimeAgo } from "../utils/format.js";
import { formatDistance } from "../utils/geo.js";
import { canCancel, getOrderCode, getStatusLabel, isActiveOrder } from "../utils/orders.js";

// Shown when a delivery order has no map pin yet, e.g. because the
// connection dropped between placing the order and saving the pin
function MissingPin({ orderId, onCreated }) {
  const [location, setLocation] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function save() {
    setSaving(true);
    setError("");
    try {
      onCreated(await createDelivery(orderId, location));
    } catch (saveError) {
      setError(getErrorMessage(saveError, "delivery"));
      setSaving(false);
    }
  }

  return (
    <section className="side-card is-main" aria-labelledby="missing-pin">
      <h2 id="missing-pin">One more step: where should we deliver?</h2>
      <p className="muted">Your order is placed, but we still need a pin on the map to send a rider.</p>
      <AlertMessage>{error}</AlertMessage>
      <LocationPicker value={location} onChange={setLocation} disabled={saving} />
      <button type="button" className="cta" disabled={!location || saving} onClick={save}>
        {saving ? "Saving…" : "Save delivery pin"}
      </button>
    </section>
  );
}

function Tracking({ delivery }) {
  const now = useNow();
  const open = isOpenDelivery(delivery);

  return (
    <section className="tracking" aria-label="Delivery">
      <div className="tracking-head" aria-live="polite">
        <h2>{getDeliveryHeadline(delivery, now)}</h2>
        {open && delivery.route && (
          <p className="muted">
            {formatDistance(delivery.route.distance_meters)}{" "}
            {delivery.status === "ASSIGNED" && delivery.rider_location ? "to the restaurant" : "to your door"}
          </p>
        )}
      </div>
      {open && <DeliveryMap deliveries={[delivery]} label="Live delivery map" className="is-tracking" />}
      <div className="tracking-foot">
        {delivery.rider ? (
          <div className="rider-line">
            <Avatar user={delivery.rider} size={44} />
            <span>
              <strong>{delivery.rider.name}</strong>
              <small className="muted">Your rider</small>
            </span>
          </div>
        ) : (
          <p className="muted">Your rider's name appears here as soon as one is on the job.</p>
        )}
        <p className="tracking-address">
          <small className="muted">Delivering to</small>
          {delivery.dropoff.address}
        </p>
      </div>
    </section>
  );
}

// Order details with live tracking. Kitchen steps are checked every few
// seconds; the rider's moves arrive straight away over the live connection.
export default function OrderPage() {
  const { id } = useParams();
  const location = useLocation();
  const showToast = useToast();
  usePageTitle("Order " + getOrderCode(id));

  const order = useResource(() => getOrder(id), id, 8000);
  const isDelivery = order.data?.order_type === "DELIVERY";
  const delivery = useResource(
    () => (isDelivery ? getOrderDelivery(id) : Promise.resolve(null)),
    isDelivery ? id : "none",
    30000
  );

  useDeliveryEvents((event) => {
    if (event.type === "connected") {
      delivery.reload();
      return;
    }
    if (!delivery.data) return;
    delivery.setData((current) => applyDeliveryEvent(current, event));
    // Picking up and delivering also change the order's own status
    if (event.type === "updated" && event.delivery._id === delivery.data._id) order.reload();
  });

  // Tell the customer when the status changes while they're watching
  const lastStatus = useRef(null);
  const current = order.data;
  useEffect(() => {
    if (!current) return;
    if (lastStatus.current && lastStatus.current !== current.status) {
      showToast(`Order ${getOrderCode(current)}: ${getStatusLabel(current)}`);
    }
    lastStatus.current = current.status;
  }, [current, showToast]);

  const cancel = useConfirmDelete(async () => {
    await cancelMyOrder(id);
    await order.reload();
    delivery.reload();
  }, "orders");

  if (!current) {
    return (
      <main className="page is-narrow">
        {order.error ? (
          <>
            <AlertMessage>{getErrorMessage(order.error, "orders")}</AlertMessage>
            <Link className="btn-ghost" to="/orders">
              Back to my orders
            </Link>
          </>
        ) : (
          <p className="empty">Loading your order…</p>
        )}
      </main>
    );
  }

  const active = isActiveOrder(current);
  // `loading` is still true for a moment after the order arrives
  const needsPin = isDelivery && active && !delivery.loading && !delivery.error && !delivery.data;
  const justPlaced = Boolean(location.state?.justPlaced) && current.status === "PENDING";

  return (
    <main className="page">
      <Link className="back-link" to="/orders">
        ← My orders
      </Link>
      <header className="page-head">
        <h1 className="page-title">{justPlaced ? "Order placed. Thank you!" : "Order " + getOrderCode(current)}</h1>
        <OrderStatusBadge order={current} />
      </header>

      <section className="side-card is-main" aria-label="Progress">
        <OrderProgress order={current} />
      </section>

      <div className="two-columns">
        <div className="column">
          {needsPin && <MissingPin orderId={id} onCreated={delivery.setData} />}
          {delivery.error && <AlertMessage>{getErrorMessage(delivery.error, "delivery")}</AlertMessage>}
          {isDelivery && delivery.data && <Tracking delivery={delivery.data} />}
          {current.order_type === "PICKUP" && (
            <section className="side-card is-main">
              <h2>{current.status === "READY" ? "Your order is ready to collect" : "Pickup"}</h2>
              <p className="muted">
                Show the code <strong className="pickup-code">{getOrderCode(current)}</strong> at the counter.
              </p>
            </section>
          )}
        </div>

        <aside className="side-card" aria-label="Order details">
          <h2 className="panel-title">
            {getOrderCode(current)} · {formatTimeAgo(current.createdAt)}
          </h2>
          <OrderSummary lines={current.items} total={current.total_amount} />
          {current.notes && (
            <p className="order-note">
              <small className="muted">Your note</small>
              {current.notes}
            </p>
          )}
          {canCancel(current) && (
            <button type="button" className="btn-link danger" onClick={() => cancel.ask(current)}>
              Cancel this order
            </button>
          )}
        </aside>
      </div>

      <ConfirmDialog
        open={cancel.open}
        title="Cancel this order?"
        message="The restaurant won't prepare it. This can't be undone."
        confirmLabel="Yes, cancel it"
        busyLabel="Cancelling…"
        cancelLabel="Keep my order"
        busy={cancel.busy}
        error={cancel.error}
        onConfirm={cancel.confirm}
        onCancel={cancel.cancel}
      />
    </main>
  );
}
