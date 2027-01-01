import { useState } from "react";
import AlertMessage from "../components/auth/AlertMessage.jsx";
import EmptyState from "../components/common/EmptyState.jsx";
import DeliveryMap from "../components/map/DeliveryMap.jsx";
import { BikeIcon, PinIcon, UtensilsIcon } from "../components/admin/AdminIcons.jsx";
import { useDeliveryEvents } from "../hooks/useDeliveryEvents.js";
import { useNow } from "../hooks/useNow.js";
import { usePageTitle } from "../hooks/usePageTitle.js";
import { useResource } from "../hooks/useResource.js";
import { useRide } from "../hooks/useRide.js";
import { useToast } from "../hooks/useToast.js";
import {
  acceptDelivery,
  getAvailableDeliveries,
  getMyActiveDelivery,
  getMyDeliveries,
  updateDeliveryStatus,
} from "../services/deliveryService.js";
import { applyDeliveryEvent, DELIVERY_STATUS_LABELS, getMinutesLeft, isOpenDelivery } from "../utils/delivery.js";
import { getErrorMessage } from "../utils/errorMessages.js";
import { formatTimeAgo } from "../utils/format.js";
import { formatDistance } from "../utils/geo.js";
import { countItems, describeItems, getOrderCode, ORDER_STATUS_LABELS } from "../utils/orders.js";
import { DEMO_RIDE_ENABLED } from "../config.js";

// The delivery the rider is working on, with the map and the next step
function ActiveDelivery({ delivery, onChange, onFinished }) {
  const showToast = useToast();
  const now = useNow();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const ride = useRide(delivery, onChange);

  const goingToRestaurant = delivery.status === "ASSIGNED";
  const foodReady = delivery.order.status === "READY" || delivery.order.status === "OUT_FOR_DELIVERY";
  const place = goingToRestaurant ? delivery.pickup : delivery.dropoff;

  async function moveOn() {
    const status = goingToRestaurant ? "PICKED_UP" : "DELIVERED";
    setSaving(true);
    setError("");
    try {
      const updated = await updateDeliveryStatus(delivery._id, status);
      if (status === "DELIVERED") {
        showToast("Delivered. Nice work!");
        onFinished();
        return;
      }
      onChange(updated);
      showToast("Picked up. Now take it to " + updated.dropoff.address);
    } catch (saveError) {
      setError(getErrorMessage(saveError, "delivery"));
    }
    setSaving(false);
  }

  return (
    <section className="ride" aria-label="Your current delivery">
      <DeliveryMap deliveries={[delivery]} label="Your route" className="is-ride" />

      <div className="ride-panel">
        <p className="eyebrow">
          <span className="eyebrow-dot" /> {goingToRestaurant ? "Step 1 of 2 · Pick up" : "Step 2 of 2 · Drop off"}
        </p>
        <h2>{place.address}</h2>
        {delivery.route && delivery.rider_location && (
          <p className="ride-numbers">
            <strong>{getMinutesLeft(delivery.route, now)} min</strong>
            <span className="muted">
              {formatDistance(delivery.route.distance_meters)}
              {delivery.route.is_estimate && " (estimate)"}
            </span>
          </p>
        )}

        <dl className="ride-details">
          <div>
            <dt>Order</dt>
            <dd>{getOrderCode(delivery.order)}</dd>
          </div>
          <div>
            <dt>Customer</dt>
            <dd>{delivery.customer?.name || "—"}</dd>
          </div>
          <div>
            <dt>Dishes</dt>
            <dd>{describeItems(delivery.order.items)}</dd>
          </div>
          {delivery.order.notes && (
            <div>
              <dt>Note</dt>
              <dd>{delivery.order.notes}</dd>
            </div>
          )}
        </dl>

        <AlertMessage>{error || ride.error}</AlertMessage>

        <div className="share-row">
          <span>
            <strong>{ride.mode === "off" ? "Location sharing is off" : "Sharing your location"}</strong>
            <small className="muted">
              {ride.mode === "off" && "Turn it on so the customer can follow you."}
              {ride.mode === "gps" && "The customer sees you moving on their map."}
              {ride.mode === "demo" && "Demo ride: driving along the route by itself."}
            </small>
          </span>
          {ride.mode === "off" ? (
            <span className="share-buttons">
              <button type="button" className="btn-small" onClick={() => ride.start("gps")}>
                Share location
              </button>
              {DEMO_RIDE_ENABLED && (
                <button type="button" className="btn-small" onClick={() => ride.start("demo")}>
                  Demo ride
                </button>
              )}
            </span>
          ) : (
            <button type="button" className="btn-small" onClick={ride.stop}>
              Stop
            </button>
          )}
        </div>

        <button type="button" className="cta is-block" disabled={saving || (goingToRestaurant && !foodReady)} onClick={moveOn}>
          {saving && "Saving…"}
          {!saving && (goingToRestaurant ? "I've picked up the order" : "I've delivered it")}
        </button>
        {goingToRestaurant && !foodReady && (
          <p className="muted small ride-wait">
            The kitchen isn't finished yet ({ORDER_STATUS_LABELS[delivery.order.status].toLowerCase()}). You can pick it up
            when it's ready.
          </p>
        )}
      </div>
    </section>
  );
}

function AvailableDeliveries({ deliveries, onAccepted, onRefresh }) {
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");

  async function accept(delivery) {
    setBusyId(delivery._id);
    setError("");
    try {
      onAccepted(await acceptDelivery(delivery._id));
    } catch (acceptError) {
      setError(getErrorMessage(acceptError, "delivery"));
      setBusyId(null);
      onRefresh(); // most likely another rider was faster
    }
  }

  return (
    <>
      <AlertMessage>{error}</AlertMessage>
      {deliveries.length === 0 && (
        <EmptyState icon={<BikeIcon size={30} />} title="No deliveries waiting">
          New ones appear here by themselves. Keep this page open.
        </EmptyState>
      )}
      <ul className="job-list">
        {deliveries.map((delivery) => (
          <li key={delivery._id}>
            <div className="job-route">
              <p>
                <UtensilsIcon size={18} /> {delivery.pickup.address}
              </p>
              <p>
                <PinIcon size={18} /> {delivery.dropoff.address}
              </p>
            </div>
            <p className="job-facts">
              {delivery.route && (
                <>
                  <strong>{formatDistance(delivery.route.distance_meters)}</strong>
                  <span>{Math.max(1, Math.round(delivery.route.duration_seconds / 60))} min drive</span>
                </>
              )}
              <span>{countItems(delivery.order.items)} items</span>
              <span>Food: {ORDER_STATUS_LABELS[delivery.order.status].toLowerCase()}</span>
              <span>{formatTimeAgo(delivery.createdAt)}</span>
            </p>
            <button type="button" className="cta" disabled={busyId !== null} onClick={() => accept(delivery)}>
              {busyId === delivery._id ? "Accepting…" : "Accept"}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

// The rider's page: take a delivery, follow the route, finish it
export default function RiderPage() {
  usePageTitle("Deliveries");
  const showToast = useToast();
  // The kitchen's progress isn't a delivery event, so check it regularly
  const active = useResource(getMyActiveDelivery, "active", 10000);
  const available = useResource(getAvailableDeliveries, "available", 10000);
  const history = useResource(() => getMyDeliveries({ limit: 8 }), "history");

  function refreshAll() {
    active.reload();
    available.reload();
    history.reload();
  }

  useDeliveryEvents((event) => {
    if (event.type === "connected") refreshAll();
    if (event.type === "removed") {
      showToast("That delivery was given to another rider", "error");
      refreshAll();
    }
    if (event.type === "location") active.setData((current) => applyDeliveryEvent(current, event));
    if (event.type === "updated") {
      if (!isOpenDelivery(event.delivery)) {
        refreshAll();
      } else {
        // Also covers a delivery that staff just assigned to this rider
        if (active.data?._id !== event.delivery._id) showToast("You have a new delivery");
        active.setData(event.delivery);
      }
    }
  });

  const finished = (history.data?.deliveries || []).filter((delivery) => !isOpenDelivery(delivery));
  const error = active.error || available.error;

  return (
    <main className="page">
      <header className="page-head">
        <h1 className="page-title">{active.data ? "Your delivery" : "Deliveries to take"}</h1>
      </header>

      {error && <AlertMessage>{getErrorMessage(error, "delivery")}</AlertMessage>}
      {active.loading && !active.data && <p className="empty">Loading…</p>}

      {active.data && (
        <ActiveDelivery key={active.data._id} delivery={active.data} onChange={active.setData} onFinished={refreshAll} />
      )}
      {!active.data && !active.loading && available.data && (
        <AvailableDeliveries
          deliveries={available.data}
          onAccepted={(delivery) => active.setData(delivery)}
          onRefresh={refreshAll}
        />
      )}

      {finished.length > 0 && (
        <section aria-labelledby="finished-heading">
          <h2 id="finished-heading" className="section-title is-small">
            Your last deliveries
          </h2>
          <ul className="done-list">
            {finished.map((delivery) => (
              <li key={delivery._id}>
                <strong>{getOrderCode(delivery.order)}</strong>
                <span>{delivery.dropoff.address}</span>
                <span className={"tag is-" + delivery.status.toLowerCase()}>{DELIVERY_STATUS_LABELS[delivery.status]}</span>
                <small className="muted">{formatTimeAgo(delivery.updatedAt)}</small>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
