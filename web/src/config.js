// App-wide settings read from web/.env (Vite only exposes VITE_ variables).

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api";

// Where the restaurant is. The API keeps its own copy (RESTAURANT_* in
// api/.env) for the delivery routes; this one centres the map before there
// is a delivery to show, so keep the two the same.
export const RESTAURANT = {
  address: import.meta.env.VITE_RESTAURANT_ADDRESS || "Hiriketiya, Dikwella",
  latitude: Number(import.meta.env.VITE_RESTAURANT_LATITUDE) || 5.9643,
  longitude: Number(import.meta.env.VITE_RESTAURANT_LONGITUDE) || 80.7076,
};

// Shows the "Demo ride" button on the rider page, which drives along the route
// without leaving the desk. Leave it off for a real restaurant.
export const DEMO_RIDE_ENABLED = import.meta.env.VITE_DEMO_RIDE_ENABLED === "true";

// OpenStreetMap needs no API key, but it has to be credited on every map
export const MAP_TILE_URL = import.meta.env.VITE_MAP_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
export const MAP_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors';
