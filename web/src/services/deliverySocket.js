import { io } from "socket.io-client";
import { refreshAccessToken } from "./api.js";
import { getAccessToken } from "../utils/storage.js";
import { API_BASE_URL } from "../config.js";

// The live connection to the API (Socket.io, see delivery.socket.ts).
// The API pushes three events and only sends each user their own deliveries.
// Pages don't use the socket directly: they subscribe here (through
// hooks/useDeliveryEvents.js) and get one of these:
//   { type: "connected" }                                - (re)connected, reload once
//   { type: "updated", delivery }                        - status, rider or route changed
//   { type: "location", delivery_id, rider_location }    - the rider moved
//   { type: "removed", delivery_id }                     - given to another rider

const listeners = new Set();
let socket = null;

export function subscribeToDeliveries(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function publish(event) {
  listeners.forEach((listener) => listener(event));
}

export function connectDeliverySocket() {
  if (socket) return;

  let triedNewToken = false;
  const connection = io({
    path: API_BASE_URL + "/socket.io",
    // Called for every connection, so a reconnect always sends the newest token
    auth: (send) => send({ token: getAccessToken() }),
  });
  socket = connection;

  connection.on("connect", () => {
    triedNewToken = false;
    publish({ type: "connected" });
  });
  connection.on("delivery:updated", (data) => publish({ type: "updated", ...data }));
  connection.on("delivery:location", (data) => publish({ type: "location", ...data }));
  connection.on("delivery:removed", (data) => publish({ type: "removed", ...data }));

  // Socket.io retries by itself after network problems, but not when the API
  // refuses the token. Access tokens last an hour, so get a new one and try
  // again - once straight away, after that every 30 seconds.
  connection.on("connect_error", (error) => {
    if (error.message !== "Unauthorized") return;
    const wait = triedNewToken ? 30000 : 0;
    triedNewToken = true;
    setTimeout(() => {
      if (socket !== connection) return; // signed out in the meantime
      refreshAccessToken()
        .then(() => socket === connection && connection.connect())
        .catch(() => {}); // the next normal request signs the user out
    }, wait);
  });
}

export function disconnectDeliverySocket() {
  if (socket) socket.disconnect();
  socket = null;
}
