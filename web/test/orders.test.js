// Unit tests for the ordering, map and delivery helpers
// (Mocha TDD interface + chai assert)
import chai from "chai";
import {
  canCancel,
  describeItems,
  getNextStatuses,
  getOrderCode,
  getOrderSteps,
  getStatusLabel,
} from "../src/utils/orders.js";
import { decodePolyline, formatDistance, getDistance, getStepsAlong } from "../src/utils/geo.js";
import { applyDeliveryEvent, getDeliveryHeadline, getMinutesLeft } from "../src/utils/delivery.js";
import { validateCheckout } from "../src/utils/validation.js";
import { getFoodKind } from "../src/utils/foodKind.js";

const assert = chai.assert;

suite("Order rules", function () {
  test("a ready order goes to the rider, or to the customer for pickup", function () {
    assert.deepEqual(getNextStatuses({ status: "READY", order_type: "DELIVERY" }), ["OUT_FOR_DELIVERY"]);
    assert.deepEqual(getNextStatuses({ status: "READY", order_type: "PICKUP" }), ["DELIVERED"]);
    assert.deepEqual(getNextStatuses({ status: "DELIVERED", order_type: "PICKUP" }), []);
  });

  test("an order can be cancelled until the kitchen starts cooking", function () {
    assert.isTrue(canCancel({ status: "PENDING" }));
    assert.isTrue(canCancel({ status: "CONFIRMED" }));
    assert.isFalse(canCancel({ status: "PREPARING" }));
  });

  test("the short code is the end of the id", function () {
    assert.equal(getOrderCode("6954c0f0a1b2c3d4e5f60718"), "#F60718");
    assert.equal(getOrderCode({ _id: "6954c0f0a1b2c3d4e5f60718" }), "#F60718");
    assert.equal(getOrderCode(null), "#—");
  });

  test("the progress bar marks finished, current and coming steps", function () {
    const steps = getOrderSteps({ status: "PREPARING", order_type: "DELIVERY" });
    assert.deepEqual(steps.map((step) => step.state), ["done", "done", "current", "next", "next", "next"]);
    assert.lengthOf(getOrderSteps({ status: "PENDING", order_type: "PICKUP" }), 5);
  });

  test("a finished pickup order is called collected", function () {
    assert.equal(getStatusLabel({ status: "DELIVERED", order_type: "PICKUP" }), "Collected");
    assert.equal(getStatusLabel({ status: "DELIVERED", order_type: "DELIVERY" }), "Delivered");
  });

  test("dishes are listed with their quantity", function () {
    assert.equal(describeItems([{ name: "Kottu", quantity: 2 }, { name: "Tea", quantity: 1 }]), "2 × Kottu, 1 × Tea");
  });
});

suite("Map helpers", function () {
  test("decodes the example from Google's polyline documentation", function () {
    assert.deepEqual(decodePolyline("_p~iF~ps|U_ulLnnqC_mqNvxq`@"), [
      [38.5, -120.2],
      [40.7, -120.95],
      [43.252, -126.453],
    ]);
    assert.deepEqual(decodePolyline(undefined), []);
  });

  test("one degree of latitude is about 111 km", function () {
    assert.closeTo(getDistance([5, 80], [6, 80]), 111195, 100);
  });

  test("the demo ride moves in equal steps and ends at the door", function () {
    // Arrange: a path with one short and one long part
    const path = [[0, 0], [0, 0.01], [0, 0.1]];
    // Act
    const steps = getStepsAlong(path, 10);
    // Assert
    assert.lengthOf(steps, 10);
    assert.closeTo(steps[0][1], 0.01, 1e-6);
    assert.closeTo(steps[4][1], 0.05, 1e-6);
    assert.closeTo(steps[9][1], 0.1, 1e-9);
  });

  test("distances are shown in metres or kilometres", function () {
    assert.equal(formatDistance(847), "850 m");
    assert.equal(formatDistance(2140), "2.1 km");
    assert.equal(formatDistance(12400), "12 km");
  });
});

suite("Delivery helpers", function () {
  const now = new Date("2026-12-21T10:50:00").getTime();
  const route = { duration_seconds: 600, distance_meters: 3000, updated_at: new Date(now - 120000).toISOString() };
  const delivery = { _id: "d1", status: "PICKED_UP", rider: { name: "Kasun Perera" }, route };

  test("the minutes count down but never reach zero", function () {
    assert.equal(getMinutesLeft(route, now), 8);
    assert.equal(getMinutesLeft(route, now + 3600000), 1);
  });

  test("the headline follows the status", function () {
    assert.equal(getDeliveryHeadline({ status: "PENDING" }, now), "We're finding you a rider");
    assert.equal(getDeliveryHeadline({ ...delivery, status: "ASSIGNED" }, now), "Kasun is heading to the restaurant");
    assert.equal(getDeliveryHeadline(delivery, now), "Arriving in about 8 min");
  });

  test("a live event only changes the delivery it is about", function () {
    const place = { latitude: 5.96, longitude: 80.7 };
    const moved = applyDeliveryEvent(delivery, { type: "location", delivery_id: "d1", rider_location: place });
    assert.deepEqual(moved.rider_location, place);
    assert.equal(applyDeliveryEvent(delivery, { type: "location", delivery_id: "d2", rider_location: place }), delivery);
  });
});

suite("Checkout form", function () {
  const empty = { orderType: "DELIVERY", address: "", city: "", postalCode: "", notes: "", location: null };

  test("a delivery needs an address, a city and a pin", function () {
    assert.hasAllKeys(validateCheckout(empty), ["address", "city", "location"]);
  });

  test("a pickup order needs none of them", function () {
    assert.deepEqual(validateCheckout({ ...empty, orderType: "PICKUP" }), {});
  });

  test("a complete delivery has no errors", function () {
    const values = { ...empty, address: "12 Beach Road", city: "Dikwella", location: { latitude: 5.97, longitude: 80.7 } };
    assert.deepEqual(validateCheckout(values), {});
  });
});

suite("Dish drawings", function () {
  test("the drawing comes from the name, then the category", function () {
    assert.equal(getFoodKind("Prawn curry"), "fish");
    assert.equal(getFoodKind("The usual", "Drinks"), "drink");
    assert.equal(getFoodKind("Chef's special"), "plate");
  });
});
