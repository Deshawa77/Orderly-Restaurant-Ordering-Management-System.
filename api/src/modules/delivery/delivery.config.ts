// Importing env.js first makes sure api/.env has been loaded.
import "../../config/env.js";
import { ServiceUnavailableError } from "../../errors/ServiceUnavailableError.js";
import type { IDeliveryPlace } from "../../models/delivery.model.js";

// The public OSRM server is fine for development and demos. Set OSRM_URL to
// use another one.
export function get_osrm_url(): string {
  return process.env.OSRM_URL?.trim() || "https://router.project-osrm.org";
}

// Where riders collect the orders.
export function get_restaurant_location(): IDeliveryPlace {
  const address = process.env.RESTAURANT_ADDRESS?.trim();
  const latitude = Number(process.env.RESTAURANT_LATITUDE || NaN);
  const longitude = Number(process.env.RESTAURANT_LONGITUDE || NaN);

  if (
    !address ||
    !(Math.abs(latitude) <= 90) ||
    !(Math.abs(longitude) <= 180)
  ) {
    throw new ServiceUnavailableError(
      "The restaurant location is not configured"
    );
  }

  return { address, latitude, longitude };
}
