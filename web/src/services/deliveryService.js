import { request } from "./api.js";
import { buildQuery } from "../utils/query.js";

// Routes from api/src/modules/delivery/delivery.routes.ts (mounted at
// /api/delivery). Live changes arrive through services/deliverySocket.js.

// 201 { message, delivery } - location: { latitude, longitude } from the map pin
export async function createDelivery(orderId, location) {
  const data = await request("/delivery", {
    method: "POST",
    auth: true,
    body: { order_id: orderId, location },
  });
  return data.delivery;
}

// The delivery of one order, or null when it has none yet
export async function getOrderDelivery(orderId) {
  try {
    const data = await request("/delivery/order/" + orderId, { auth: true });
    return data.delivery;
  } catch (error) {
    if (error.status === 404) return null;
    throw error;
  }
}

// ---------- Admin and staff ----------

// 200 { deliveries, pagination } - filters: { status, page, limit, sort_order }
export function getDeliveries(filters) {
  return request("/delivery" + buildQuery(filters), { auth: true });
}

// Riders who are free right now: [{ _id, name, profile_picture }]
export async function getAvailableRiders() {
  const data = await request("/delivery/riders", { auth: true });
  return data.riders;
}

export async function assignRider(deliveryId, riderId) {
  const data = await request("/delivery/" + deliveryId + "/assign", {
    method: "PATCH",
    auth: true,
    body: { rider_id: riderId },
  });
  return data.delivery;
}

// ---------- Riders ----------

// Confirmed orders that nobody has taken, oldest first
export async function getAvailableDeliveries() {
  const data = await request("/delivery/available", { auth: true });
  return data.deliveries;
}

export function getMyDeliveries(filters) {
  return request("/delivery/my" + buildQuery(filters), { auth: true });
}

// A rider has at most one active delivery (the API makes sure of it)
export async function getMyActiveDelivery() {
  const [assigned, pickedUp] = await Promise.all([
    getMyDeliveries({ status: "ASSIGNED", limit: 1 }),
    getMyDeliveries({ status: "PICKED_UP", limit: 1 }),
  ]);
  return assigned.deliveries[0] || pickedUp.deliveries[0] || null;
}

export async function acceptDelivery(deliveryId) {
  const data = await request("/delivery/" + deliveryId + "/accept", { method: "PATCH", auth: true });
  return data.delivery;
}

// status: "PICKED_UP" (the order must be READY) or "DELIVERED"
export async function updateDeliveryStatus(deliveryId, status) {
  const data = await request("/delivery/" + deliveryId + "/status", {
    method: "PATCH",
    auth: true,
    body: { status },
  });
  return data.delivery;
}

export async function sendRiderLocation(deliveryId, location) {
  const data = await request("/delivery/" + deliveryId + "/location", {
    method: "PATCH",
    auth: true,
    body: location,
  });
  return data.delivery;
}
