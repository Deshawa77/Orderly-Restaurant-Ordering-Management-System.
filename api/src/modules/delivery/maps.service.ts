import { get_osrm_url } from "./delivery.config.js";
import type { ICoordinates } from "../../models/delivery.model.js";

// Road routes come from OSRM, a free routing service that uses
// OpenStreetMap data and needs no API key. Its public server allows one
// request per second and asks every app to identify itself.
const REQUEST_INTERVAL = 1000; //milliseconds
const MAX_WAIT = 3000; //milliseconds
const REQUEST_TIMEOUT = 5000; //milliseconds
const USER_AGENT = "orderly-restaurant-api/1.0 (university project)";

const EARTH_RADIUS = 6371000; //meters
const ROAD_FACTOR = 1.3; // roads are longer than a straight line
const AVERAGE_SPEED = 25 / 3.6; // 25 km/h in meters per second

let next_request_at = 0;

export interface RouteResult {
  distance_meters: number;
  duration_seconds: number;
  polyline?: string;
  is_estimate: boolean;
}

// Road route, distance and travel time between two points. A delivery must
// not stop working because the free server is busy or down, so in those cases
// a straight-line estimate is returned instead.
export async function get_route(
  origin: ICoordinates,
  destination: ICoordinates
): Promise<RouteResult> {
  if (!(await wait_for_turn())) {
    return estimate_route(origin, destination);
  }

  // OSRM expects longitude first.
  const points = [origin, destination]
    .map(({ latitude, longitude }) => `${longitude},${latitude}`)
    .join(";");

  try {
    const response = await fetch(
      `${get_osrm_url()}/route/v1/driving/${points}?overview=full&geometries=polyline`,
      {
        headers: { "User-Agent": USER_AGENT },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT),
      }
    );

    const data: any = await response.json();
    const route = data.routes?.[0];

    if (!response.ok || data.code !== "Ok" || !route) {
      throw new Error(data.message ?? "No route found");
    }

    return {
      distance_meters: Math.round(route.distance),
      duration_seconds: Math.round(route.duration),
      polyline: route.geometry,
      is_estimate: false,
    };
  } catch (err) {
    console.error(
      "OSRM failed, using an estimate:",
      err instanceof Error ? err.message : err
    );

    return estimate_route(origin, destination);
  }
}

// Spaces the requests one second apart. Returns false when too many are
// already waiting.
async function wait_for_turn(): Promise<boolean> {
  const now = Date.now();
  const wait = Math.max(0, next_request_at - now);

  if (wait > MAX_WAIT) {
    return false;
  }

  next_request_at = now + wait + REQUEST_INTERVAL;

  if (wait > 0) {
    await new Promise((resolve) => setTimeout(resolve, wait));
  }

  return true;
}

export function estimate_route(
  origin: ICoordinates,
  destination: ICoordinates
): RouteResult {
  const distance = get_distance(origin, destination) * ROAD_FACTOR;

  return {
    distance_meters: Math.round(distance),
    duration_seconds: Math.round(distance / AVERAGE_SPEED),
    is_estimate: true,
  };
}

// Straight-line distance in meters (haversine formula).
export function get_distance(from: ICoordinates, to: ICoordinates): number {
  const to_radians = (degrees: number) => (degrees * Math.PI) / 180;

  const lat_difference = to_radians(to.latitude - from.latitude);
  const lng_difference = to_radians(to.longitude - from.longitude);

  const a =
    Math.sin(lat_difference / 2) ** 2 +
    Math.cos(to_radians(from.latitude)) *
      Math.cos(to_radians(to.latitude)) *
      Math.sin(lng_difference / 2) ** 2;

  return 2 * EARTH_RADIUS * Math.asin(Math.min(1, Math.sqrt(a)));
}
