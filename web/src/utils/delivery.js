// Delivery wording and rules, matching api/src/models/delivery.model.ts

export const DELIVERY_STATUS_LABELS = {
  PENDING: "Waiting for a rider",
  ASSIGNED: "Rider assigned",
  PICKED_UP: "On the way",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

export function isOpenDelivery(delivery) {
  return delivery.status !== "DELIVERED" && delivery.status !== "CANCELLED";
}

export function hasRider(delivery) {
  return delivery.status === "ASSIGNED" || delivery.status === "PICKED_UP";
}

// Minutes left on the route, counting down since the API worked it out
export function getMinutesLeft(route, now = Date.now()) {
  const passed = Math.max(0, (now - new Date(route.updated_at).getTime()) / 1000);
  return Math.max(1, Math.round((route.duration_seconds - passed) / 60));
}

// One sentence about where the delivery is, for the customer
export function getDeliveryHeadline(delivery, now = Date.now()) {
  const rider = delivery.rider ? delivery.rider.name.split(" ")[0] : "Your rider";
  const about = delivery.route?.is_estimate ? "roughly " : "about ";

  if (delivery.status === "PENDING") return "We're finding you a rider";
  if (delivery.status === "ASSIGNED") {
    if (delivery.route && delivery.rider_location) {
      return `${rider} reaches the restaurant in ${about}${getMinutesLeft(delivery.route, now)} min`;
    }
    return `${rider} is heading to the restaurant`;
  }
  if (delivery.status === "PICKED_UP") {
    if (delivery.route) return `Arriving in ${about}${getMinutesLeft(delivery.route, now)} min`;
    return `${rider} is on the way to you`;
  }
  if (delivery.status === "DELIVERED") return "Delivered. Enjoy your meal!";
  return "This delivery was cancelled";
}

// Puts a live event into a list or a single delivery. Used by every page
// that shows deliveries, so they all react in the same way.
export function applyDeliveryEvent(delivery, event) {
  if (!delivery) return delivery;
  if (event.type === "updated" && event.delivery._id === delivery._id) return event.delivery;
  if (event.type === "location" && event.delivery_id === delivery._id) {
    return { ...delivery, rider_location: event.rider_location };
  }
  return delivery;
}
