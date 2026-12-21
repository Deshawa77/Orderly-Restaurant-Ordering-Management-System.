// App-wide switches read from web/.env (Vite only exposes VITE_ variables).

// The API has no orders, menu items or sales endpoints yet, so the admin
// dashboard uses the sample data in src/data/ until they exist.
// Set VITE_USE_SAMPLE_DATA=false once the backend has them: every service
// already contains the real API call, so nothing else needs to change.
export const USE_SAMPLE_DATA = import.meta.env.VITE_USE_SAMPLE_DATA !== "false";
