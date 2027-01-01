import { useState } from "react";
import AlertMessage from "../auth/AlertMessage.jsx";
import Avatar from "../account/Avatar.jsx";
import EmptyState from "../common/EmptyState.jsx";
import Pager from "../common/Pager.jsx";
import DeliveryMap from "../map/DeliveryMap.jsx";
import { BikeIcon } from "../admin/AdminIcons.jsx";
import { useAuth } from "../../hooks/useAuth.js";
import { useDeliveryEvents } from "../../hooks/useDeliveryEvents.js";
import { useNow } from "../../hooks/useNow.js";
import { useResource } from "../../hooks/useResource.js";
import { useToast } from "../../hooks/useToast.js";
import { assignRider, getAvailableRiders, getDeliveries } from "../../services/deliveryService.js";
import { applyDeliveryEvent, DELIVERY_STATUS_LABELS, getMinutesLeft, hasRider, isOpenDelivery } from "../../utils/delivery.js";
import { getErrorMessage } from "../../utils/errorMessages.js";
import { formatMoney, formatTimeAgo } from "../../utils/format.js";
import { formatDistance } from "../../utils/geo.js";
import { describeItems, getOrderCode, ORDER_STATUS_LABELS } from "../../utils/orders.js";
import { hasPermission } from "../../utils/permissions.js";
import "../../styles/shop.css";

const OPEN_STATUSES = ["PENDING", "ASSIGNED", "PICKED_UP"];

async function loadOpenDeliveries() {
  const pages = await Promise.all(
    OPEN_STATUSES.map((status) => getDeliveries({ status, limit: 100, sort_order: "asc" }))
  );
  return pages.flatMap((page) => page.deliveries);
}

// Choose or change the rider, until the food has been picked up
function AssignRider({ delivery, riders, onAssigned }) {
  const showToast = useToast();
  const [riderId, setRiderId] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  // The chosen rider may have become busy since the list was loaded
  const chosen = riders.some((rider) => rider._id === riderId) ? riderId : "";

  if (delivery.order?.status === "PENDING") {
    return <p className="muted small">The kitchen has to confirm this order before a rider can take it.</p>;
  }

  async function assign() {
    setSaving(true);
    setError("");
    try {
      const updated = await assignRider(delivery._id, chosen);
      showToast(`${updated.rider.name} is on ${getOrderCode(updated.order)}`);
      onAssigned(updated);
    } catch (assignError) {
      setError(getErrorMessage(assignError, "delivery"));
    }
    setSaving(false);
  }

  return (
    <div className="assign-row">
      <AlertMessage>{error}</AlertMessage>
      <label className="visually-hidden" htmlFor="rider">
        Rider
      </label>
      <select id="rider" className="field-select" value={chosen} onChange={(event) => setRiderId(event.target.value)}>
        <option value="">{riders.length === 0 ? "No free riders" : "Choose a free rider"}</option>
        {riders.map((rider) => (
          <option key={rider._id} value={rider._id}>
            {rider.name}
          </option>
        ))}
      </select>
      <button type="button" className="btn-accent" disabled={!chosen || saving} onClick={assign}>
        {saving && "Saving…"}
        {!saving && (delivery.rider ? "Change rider" : "Assign")}
      </button>
    </div>
  );
}

function DeliveryDetails({ delivery, riders, canAssign, onAssigned, now }) {
  return (
    <div className="dispatch-details">
      <div className="dispatch-details-head">
        <h2>{getOrderCode(delivery.order)}</h2>
        <span className={"tag is-" + delivery.status.toLowerCase()}>{DELIVERY_STATUS_LABELS[delivery.status]}</span>
        <strong>{formatMoney(delivery.order?.total_amount)}</strong>
      </div>
      <p>{delivery.dropoff.address}</p>
      <p className="muted small">
        {delivery.customer?.name || "Deleted account"} · {delivery.order && describeItems(delivery.order.items)}
      </p>
      {delivery.rider && (
        <div className="rider-line">
          <Avatar user={delivery.rider} size={38} />
          <span>
            <strong>{delivery.rider.name}</strong>
            <small className="muted">
              {delivery.rider_location && delivery.route
                ? `${getMinutesLeft(delivery.route, now)} min to the ${
                    delivery.route.destination === "RESTAURANT" ? "restaurant" : "customer"
                  }`
                : "Not sharing a location yet"}
            </small>
          </span>
        </div>
      )}
      {canAssign && delivery.status !== "PICKED_UP" && (
        <AssignRider key={delivery._id} delivery={delivery} riders={riders} onAssigned={onAssigned} />
      )}
    </div>
  );
}

function History() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("DELIVERED");
  const { data, error, loading } = useResource(
    () => getDeliveries({ status, page, limit: 12 }),
    status + page
  );

  return (
    <>
      <div className="chips" role="group" aria-label="Finished deliveries">
        {["DELIVERED", "CANCELLED"].map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={status === option}
            onClick={() => {
              setStatus(option);
              setPage(1);
            }}
          >
            {DELIVERY_STATUS_LABELS[option]}
          </button>
        ))}
      </div>
      {error && <AlertMessage>{getErrorMessage(error, "delivery")}</AlertMessage>}
      <ul className="done-list" aria-busy={loading}>
        {(data?.deliveries || []).map((delivery) => (
          <li key={delivery._id}>
            <strong>{getOrderCode(delivery.order)}</strong>
            <span>{delivery.dropoff.address}</span>
            <span className="muted">{delivery.rider?.name || "No rider"}</span>
            <small className="muted">{formatTimeAgo(delivery.updatedAt)}</small>
          </li>
        ))}
      </ul>
      {data && data.deliveries.length === 0 && <p className="empty">Nothing here yet.</p>}
      <Pager
        pagination={data?.pagination}
        total={data?.pagination.total_deliveries}
        noun="deliveries"
        disabled={loading}
        onChange={setPage}
      />
    </>
  );
}

// Every open delivery on one live map, with a list to choose riders.
// Used by staff (/deliveries) and in the admin dashboard (/admin/deliveries).
export default function DispatchBoard() {
  const { user } = useAuth();
  const canAssign = hasPermission(user.role, "DELIVERY_ASSIGN");
  const [view, setView] = useState("open");
  const [selectedId, setSelectedId] = useState(null);
  const now = useNow();

  const open = useResource(loadOpenDeliveries, "open", 10000);
  const riders = useResource(() => (canAssign ? getAvailableRiders() : Promise.resolve([])), "riders", 20000);

  useDeliveryEvents((event) => {
    if (event.type === "location") {
      if (open.data) open.setData((list) => list.map((delivery) => applyDeliveryEvent(delivery, event)));
      return;
    }
    // Something started, changed hands or finished: load both lists again
    open.reload();
    riders.reload();
  });

  function handleAssigned(updated) {
    open.setData((list) => list.map((delivery) => (delivery._id === updated._id ? updated : delivery)));
    riders.reload();
  }

  const deliveries = (open.data || []).filter(isOpenDelivery);
  const selected = deliveries.find((delivery) => delivery._id === selectedId);
  const toggle = (id) => setSelectedId(id === selectedId ? null : id);

  return (
    <div className="dispatch">
      <div className="range-tabs" role="group" aria-label="Show">
        <button type="button" className={view === "open" ? "is-active" : ""} aria-pressed={view === "open"} onClick={() => setView("open")}>
          Live
        </button>
        <button
          type="button"
          className={view === "history" ? "is-active" : ""}
          aria-pressed={view === "history"}
          onClick={() => setView("history")}
        >
          Finished
        </button>
      </div>

      {open.error && <AlertMessage>{getErrorMessage(open.error, "delivery")}</AlertMessage>}

      {view === "history" && <History />}

      {view === "open" && (
        <>
          <p className="dispatch-counts muted">
            <strong>{deliveries.filter((delivery) => delivery.status === "PENDING").length}</strong> waiting for a rider ·{" "}
            <strong>{deliveries.filter(hasRider).length}</strong> with a rider
            {canAssign && (
              <>
                {" "}
                · <strong>{riders.data?.length ?? "…"}</strong> free riders
              </>
            )}
          </p>
          <div className="dispatch-grid">
            <div className="dispatch-list">
              {open.data && deliveries.length === 0 && (
                <EmptyState icon={<BikeIcon size={30} />} title="No open deliveries">
                  They appear here as soon as a customer orders.
                </EmptyState>
              )}
              <ul>
                {deliveries.map((delivery) => (
                  <li key={delivery._id} className={delivery === selected ? "is-selected" : ""}>
                    <button type="button" aria-expanded={delivery === selected} onClick={() => toggle(delivery._id)}>
                      <span className={"dispatch-dot is-" + delivery.status.toLowerCase()} />
                      <span className="dispatch-item">
                        <strong>
                          {getOrderCode(delivery.order)} · {delivery.rider?.name || "No rider"}
                        </strong>
                        <small className="muted">{delivery.dropoff.address}</small>
                      </span>
                      <span className="dispatch-end">
                        <small>{delivery.order && ORDER_STATUS_LABELS[delivery.order.status]}</small>
                        <small className="muted">
                          {delivery.route && delivery.rider_location
                            ? getMinutesLeft(delivery.route, now) + " min"
                            : delivery.route && formatDistance(delivery.route.distance_meters)}
                        </small>
                      </span>
                    </button>
                    {delivery === selected && (
                      <DeliveryDetails
                        delivery={delivery}
                        riders={riders.data || []}
                        canAssign={canAssign}
                        onAssigned={handleAssigned}
                        now={now}
                      />
                    )}
                  </li>
                ))}
              </ul>
            </div>
            <DeliveryMap
              deliveries={deliveries}
              selectedId={selectedId}
              onSelect={setSelectedId}
              label="All open deliveries"
              className="is-dispatch"
            />
          </div>
        </>
      )}
    </div>
  );
}
