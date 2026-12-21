// Unit tests for the admin dashboard helpers and the sample data store
// (Mocha TDD interface + chai assert, Arrange / Act / Assert)
import chai from "chai";
import { formatAxisValue, getNiceTicks, pickLabelIndexes } from "../src/utils/chart.js";
import { formatDayLabel, formatMoney, formatNumber, formatTimeAgo } from "../src/utils/format.js";
import { ACTIVE_STATUSES, getOrderTotal } from "../src/utils/orders.js";
import { validateMenuItem, validateOrder } from "../src/utils/validation.js";
import * as store from "../src/data/sampleStore.js";
import { countUpValue, easeOutCubic } from "../src/utils/motion.js";

const assert = chai.assert;

suite("Chart helpers", function () {
  test("axis ticks are round numbers that cover the highest value", function () {
    const ticks = getNiceTicks(6820);
    assert.deepEqual(ticks, [0, 2000, 4000, 6000, 8000]);
  });

  test("small values still get sensible ticks", function () {
    assert.deepEqual(getNiceTicks(530), [0, 200, 400, 600, 800]);
    assert.equal(getNiceTicks(0).length, 5);
  });

  test("axis values over 1000 are shortened", function () {
    assert.equal(formatAxisValue(8000), "8K");
    assert.equal(formatAxisValue(2500), "2.5K");
    assert.equal(formatAxisValue(600), "600");
  });

  test("about five labels are picked, always including the first and last point", function () {
    const indexes = pickLabelIndexes(30);
    assert.lengthOf(indexes, 5);
    assert.equal(indexes[0], 0);
    assert.equal(indexes[4], 29);
    assert.deepEqual(pickLabelIndexes(3), [0, 1, 2]);
  });
});

suite("Dashboard formatting", function () {
  test("money is shown in dollars, with or without cents", function () {
    assert.equal(formatMoney(24.5), "$24.50");
    assert.equal(formatMoney(12480, false), "$12,480");
    assert.equal(formatNumber(1245), "1,245");
  });

  test("time ago uses minutes, hours and days", function () {
    const now = new Date("2026-12-21T10:50:00").getTime();
    assert.equal(formatTimeAgo(now - 20 * 1000, now), "just now");
    assert.equal(formatTimeAgo(now - 2 * 60000, now), "2m ago");
    assert.equal(formatTimeAgo(now - 3 * 3600000, now), "3h ago");
    assert.equal(formatTimeAgo(now - 49 * 3600000, now), "2d ago");
  });

  test("chart labels come from day keys without slipping a day", function () {
    assert.equal(formatDayLabel("2026-12-06"), "Dec 06");
    assert.equal(formatDayLabel("2026-01-31", true), "Jan");
  });

  test("order totals are added up in cents", function () {
    assert.equal(getOrderTotal([{ price: 0.1, quantity: 3 }, { price: 12.5, quantity: 1 }]), 12.8);
  });
});

suite("Order and menu forms", function () {
  test("an order needs a customer name and at least one dish", function () {
    const errors = validateOrder({ customerName: " ", lines: [] });
    assert.equal(errors.customerName, "Please enter the customer's name");
    assert.equal(errors.lines, "Add at least one dish");
    assert.deepEqual(validateOrder({ customerName: "Nimali", lines: [{ name: "Tea", quantity: 1, price: 1 }] }), {});
  });

  test("a menu item price must be a positive amount with up to two decimals", function () {
    const base = { name: "Kottu", category: "Rice" };
    assert.deepEqual(validateMenuItem({ ...base, price: "9.50" }), {});
    assert.equal(validateMenuItem({ ...base, price: "9.999" }).price, "Enter a price like 9.50");
    assert.equal(validateMenuItem({ ...base, price: "0" }).price, "Price must be between 0.01 and 1000");
    assert.equal(validateMenuItem({ ...base, category: "", price: "4" }).category, "Please choose a category");
  });
});

suite("Sample data store", function () {
  setup(function () {
    store.resetSampleData(new Date("2026-12-21T10:50:00").getTime());
  });

  test("recent orders come newest first with a pagination block", async function () {
    const data = await store.listOrders({ limit: 5 });
    assert.lengthOf(data.orders, 5);
    assert.equal(data.orders[0].order_number, "ORD-248");
    assert.equal(data.pagination.total_orders, 16);
    assert.equal(data.pagination.total_pages, 4);
  });

  test("the ACTIVE filter returns pending, confirmed and preparing orders", async function () {
    const data = await store.listOrders({ status: "ACTIVE" });
    data.orders.forEach((order) => assert.include(ACTIVE_STATUSES, order.status));
    const summary = await store.getOrderSummary();
    assert.equal(summary.active_orders, data.orders.length);
  });

  test("deleting an order removes it and lowers the active count", async function () {
    // Arrange
    const before = await store.getOrderSummary();
    // Act
    await store.removeOrder("o248");
    // Assert
    const after = await store.getOrderSummary();
    const list = await store.listOrders({ limit: 100 });
    assert.isFalse(list.orders.some((order) => order._id === "o248"));
    assert.equal(after.active_orders, before.active_orders - 1);
    assert.isBelow(after.total_revenue, before.total_revenue);
  });

  test("deleting an order that doesn't exist fails with 404", async function () {
    try {
      await store.removeOrder("missing");
      assert.fail("should have thrown");
    } catch (error) {
      assert.equal(error.status, 404);
      assert.equal(error.message, "Order not found");
    }
  });

  test("a new order starts as pending and counts as active", async function () {
    const before = await store.getOrderSummary();
    const data = await store.addOrder({ customer_name: "Test", items: [{ name: "Tea", quantity: 2, price: 1.25 }] });
    assert.equal(data.order.status, "PENDING");
    assert.equal(data.order.total, 2.5);
    assert.equal((await store.getOrderSummary()).active_orders, before.active_orders + 1);
  });

  test("deleting a menu item removes it from the popular list", async function () {
    await store.removeMenuItem("m01");
    const popular = await store.getPopularItems(4);
    assert.notEqual(popular.items[0]._id, "m01");
    assert.equal(popular.items[0].name, "Beef Burger");
  });

  test("each range gives the right number of chart points", function () {
    const days = Array.from({ length: 365 }, (_, i) => ({
      date: new Date(2026, 0, 1 + i, 12).toISOString().slice(0, 10),
      revenue: 100,
      orders: 2,
    }));
    assert.lengthOf(store.groupSales(days, "7D"), 7);
    assert.lengthOf(store.groupSales(days, "30D"), 30);
    assert.lengthOf(store.groupSales(days, "90D"), 13);
    assert.lengthOf(store.groupSales(days, "1Y"), 12);
    assert.equal(store.groupSales(days, "90D")[0].revenue, 700);
  });
});

suite("Count-up animation", function () {
  test("the ease-out curve starts at 0, ends at 1 and is past halfway at the middle", function () {
    assert.equal(easeOutCubic(0), 0);
    assert.equal(easeOutCubic(1), 1);
    assert.isAbove(easeOutCubic(0.5), 0.5);
  });

  test("counts between the old and new number", function () {
    // Arrange / Act / Assert
    assert.equal(countUpValue(0, 200, 0), 0);
    assert.equal(countUpValue(0, 200, 1), 200);
    assert.equal(countUpValue(10, 4, 1), 4); // counting down after a delete
    assert.isAbove(countUpValue(0, 200, 0.5), 100);
  });

  test("progress outside 0-1 is clamped", function () {
    assert.equal(countUpValue(0, 50, 1.4), 50);
    assert.equal(countUpValue(0, 50, -1), 0);
  });
});
