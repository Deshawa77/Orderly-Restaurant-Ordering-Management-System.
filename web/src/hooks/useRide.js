import { useEffect, useRef, useState } from "react";
import { sendRiderLocation } from "../services/deliveryService.js";
import { getErrorMessage } from "../utils/errorMessages.js";
import { decodePolyline, getDistance, getStepsAlong, toLatLng } from "../utils/geo.js";

const GPS_EVERY_MS = 5000;
const DEMO_STEP_MS = 2000;
const DEMO_STEP_METERS = 60;

const toLocation = ([latitude, longitude]) => ({ latitude, longitude });
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// The road still ahead of the rider: from the closest point of the route on
function getPathAhead(delivery, target) {
  const here = toLatLng(delivery.rider_location);
  const road = decodePolyline(delivery.route?.polyline);
  let closest = 0;
  road.forEach((point, index) => {
    if (getDistance(here, point) < getDistance(here, road[closest])) closest = index;
  });
  return [here, ...road.slice(closest + 1), toLatLng(target)];
}

// Shares the rider's position while they have a delivery.
// mode: "off", "gps" (the phone's real position) or "demo" (drives along the
// route by itself, so the live map can be shown without riding anywhere).
// onDelivery gets the delivery the API sends back after each position.
export function useRide(delivery, onDelivery) {
  const [mode, setMode] = useState("off");
  const [error, setError] = useState("");
  const latest = useRef({ delivery, onDelivery });
  const deliveryId = delivery?._id;
  const status = delivery?.status;

  useEffect(() => {
    latest.current = { delivery, onDelivery };
  });

  useEffect(() => {
    if (mode === "off" || !deliveryId) return undefined;
    let stopped = false;

    async function send(location) {
      const updated = await sendRiderLocation(deliveryId, location);
      if (!stopped) latest.current.onDelivery(updated);
      return updated;
    }

    function stopWithError(message) {
      if (stopped) return;
      setError(message);
      setMode("off");
    }

    if (mode === "gps") {
      let lastSent = 0;
      const watch = navigator.geolocation.watchPosition(
        ({ coords }) => {
          if (Date.now() - lastSent < GPS_EVERY_MS) return;
          lastSent = Date.now();
          send({ latitude: coords.latitude, longitude: coords.longitude }).catch((sendError) => {
            // One lost position doesn't matter, the next one follows
            if (sendError.status !== 0) stopWithError(getErrorMessage(sendError, "delivery"));
          });
        },
        () => stopWithError("We can't read your location. Allow location access in the browser and try again."),
        { enableHighAccuracy: true, maximumAge: 5000 }
      );
      return () => {
        stopped = true;
        navigator.geolocation.clearWatch(watch);
      };
    }

    async function driveDemo() {
      const current = latest.current.delivery;
      const toRestaurant = status === "ASSIGNED";
      const target = toRestaurant ? current.pickup : current.dropoff;

      // Without a position yet, start about 1 km away from the restaurant
      const start =
        current.rider_location ||
        (toRestaurant
          ? { latitude: current.pickup.latitude + 0.008, longitude: current.pickup.longitude + 0.004 }
          : current.pickup);
      const updated = await send({ latitude: start.latitude, longitude: start.longitude });

      const path = getPathAhead(updated, target);
      const meters = path.slice(1).reduce((sum, point, index) => sum + getDistance(path[index], point), 0);
      const count = Math.min(40, Math.max(6, Math.round(meters / DEMO_STEP_METERS)));
      for (const point of getStepsAlong(path, count)) {
        await wait(DEMO_STEP_MS);
        if (stopped) return;
        await send(toLocation(point));
      }
    }

    driveDemo().catch((sendError) => stopWithError(getErrorMessage(sendError, "delivery")));
    return () => {
      stopped = true;
    };
  }, [mode, deliveryId, status]);

  function start(newMode) {
    setError("");
    if (newMode === "gps" && !navigator.geolocation) {
      setError("This browser can't share a location.");
      return;
    }
    setMode(newMode);
  }

  return { mode, error, start, stop: () => setMode("off") };
}
