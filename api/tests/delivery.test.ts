import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { get_distance, estimate_route } from "../src/modules/delivery/maps.service.ts";
import { get_restaurant_location } from "../src/modules/delivery/delivery.config.ts";
import { create_delivery_schema, location_schema, update_delivery_status_schema, get_deliveries_schema } from "../src/modules/delivery/delivery.validation.ts";

// OSRM is never called for real in these tests: fetch is replaced.
const colombo_fort = { latitude: 6.9344, longitude: 79.8428 };
const kollupitiya = { latitude: 6.9114, longitude: 79.8489 };
const order_id = "675c9a2f8e1234567890abcd";

// A fresh copy for each test, so the one-per-second limit starts empty.
async function load_maps() {
  vi.resetModules();
  return await import("../src/modules/delivery/maps.service.ts");
}

function mock_osrm(body: unknown, ok = true) {
  const mock = vi.fn().mockResolvedValue({ ok, json: async () => body });
  vi.stubGlobal("fetch", mock);
  return mock;
}

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Distance", () => {
  it("should be 0 for the same point", () => {
    expect(get_distance(colombo_fort, colombo_fort)).toBe(0);
  });

  it("should measure one degree of latitude as about 111 km", () => {
    const distance = get_distance(
      { latitude: 6, longitude: 80 },
      { latitude: 7, longitude: 80 }
    );

    expect(distance / 1000).toBeCloseTo(111.2, 1);
  });

  it("should mark an estimated route as an estimate without a polyline", () => {
    const route = estimate_route(colombo_fort, kollupitiya);

    expect(route.is_estimate).toBe(true);
    expect(route.polyline).toBeUndefined();
    expect(route.distance_meters).toBeGreaterThan(
      get_distance(colombo_fort, kollupitiya)
    );
  });
});

describe("OSRM routes", () => {
  it("should read the distance, duration and polyline", async () => {
    const { get_route } = await load_maps();
    const fetch_mock = mock_osrm({
      code: "Ok",
      routes: [{ distance: 3166.6, duration: 317.9, geometry: "abc" }],
    });

    expect(await get_route(colombo_fort, kollupitiya)).toEqual({
      distance_meters: 3167,
      duration_seconds: 318,
      polyline: "abc",
      is_estimate: false,
    });

    // OSRM needs longitude before latitude.
    expect(fetch_mock.mock.calls[0]![0]).toContain(
      "/route/v1/driving/79.8428,6.9344;79.8489,6.9114?"
    );
  });

  it("should fall back to an estimate when there is no route", async () => {
    const { get_route } = await load_maps();
    mock_osrm({ code: "NoRoute", message: "Impossible route" }, false);

    expect((await get_route(colombo_fort, kollupitiya)).is_estimate).toBe(true);
  });

  it("should fall back to an estimate when OSRM cannot be reached", async () => {
    const { get_route } = await load_maps();
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));

    expect((await get_route(colombo_fort, kollupitiya)).is_estimate).toBe(true);
  });

  it("should send at most one request per second", async () => {
    vi.useFakeTimers();
    const { get_route } = await load_maps();
    const fetch_mock = mock_osrm({
      code: "Ok",
      routes: [{ distance: 1, duration: 1, geometry: "abc" }],
    });

    const requests = Array.from({ length: 6 }, () =>
      get_route(colombo_fort, kollupitiya)
    );

    await vi.advanceTimersByTimeAsync(0);
    expect(fetch_mock).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1000);
    expect(fetch_mock).toHaveBeenCalledTimes(2);

    // Four fit in the queue, the other two get an estimate straight away.
    await vi.advanceTimersByTimeAsync(5000);
    const routes = await Promise.all(requests);

    expect(fetch_mock).toHaveBeenCalledTimes(4);
    expect(routes.filter((route) => route.is_estimate)).toHaveLength(2);
  });
});

describe("Restaurant location", () => {
  it("should read the location from the environment", () => {
    vi.stubEnv("RESTAURANT_ADDRESS", "Colombo Fort");
    vi.stubEnv("RESTAURANT_LATITUDE", "6.9344");
    vi.stubEnv("RESTAURANT_LONGITUDE", "79.8428");

    expect(get_restaurant_location()).toEqual({
      address: "Colombo Fort",
      ...colombo_fort,
    });
  });

  it.each(["", "abc", "95"])("should reject the latitude '%s'", (latitude) => {
    vi.stubEnv("RESTAURANT_ADDRESS", "Colombo Fort");
    vi.stubEnv("RESTAURANT_LATITUDE", latitude);
    vi.stubEnv("RESTAURANT_LONGITUDE", "79.8428");

    expect(() => get_restaurant_location()).toThrow("not configured");
  });
});

describe("Delivery validation", () => {
  it("should need a map pin", () => {
    expect(create_delivery_schema.safeParse({ order_id }).success).toBe(false);
    expect(
      create_delivery_schema.safeParse({ order_id, location: colombo_fort }).success
    ).toBe(true);
  });

  it("should reject an invalid order ID", () => {
    expect(create_delivery_schema.safeParse({ order_id: "123", location: colombo_fort }).success).toBe(false);
  });

  it("should reject coordinates that are not on the map", () => {
    expect(location_schema.safeParse({ latitude: 91, longitude: 0 }).success).toBe(false);
    expect(location_schema.safeParse({ latitude: 0, longitude: -181 }).success).toBe(false);
    expect(location_schema.safeParse({ latitude: "6.9", longitude: 79 }).success).toBe(false);
  });

  it("should only let a rider report PICKED_UP or DELIVERED", () => {
    expect(update_delivery_status_schema.safeParse({ status: "PICKED_UP" }).success).toBe(true);
    expect(update_delivery_status_schema.safeParse({ status: "DELIVERED" }).success).toBe(true);
    expect(update_delivery_status_schema.safeParse({ status: "CANCELLED" }).success).toBe(false);
  });

  it("should use default pagination", () => {
    expect(get_deliveries_schema.parse({})).toEqual({
      page: 1,
      limit: 10,
      sort_order: "desc",
    });
  });
});
