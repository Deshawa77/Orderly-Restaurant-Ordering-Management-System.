// Unit tests for the admin dashboard helpers
// (Mocha TDD interface + chai assert, Arrange / Act / Assert)
import chai from "chai";
import { formatAxisValue, getNiceTicks, pickLabelIndexes } from "../src/utils/chart.js";
import { formatDayLabel, formatMoney, formatNumber, formatTimeAgo } from "../src/utils/format.js";
import { validateMenuItem } from "../src/utils/validation.js";
import { getDailySales, getPopularItems, getSummary, groupSales } from "../src/utils/analytics.js";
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
});

suite("Menu item form", function () {
  test("a menu item price must be a positive amount with up to two decimals", function () {
    const base = { name: "Kottu", description: "Chopped roti", category: "c1", image: "" };
    assert.deepEqual(validateMenuItem({ ...base, price: "9.50" }), {});
    assert.equal(validateMenuItem({ ...base, price: "9.999" }).price, "Enter a price like 9.50");
    assert.equal(validateMenuItem({ ...base, price: "0" }).price, "Price must be between 0.01 and 1000");
    assert.equal(validateMenuItem({ ...base, category: "", price: "4" }).category, "Please choose a category");
  });

  test("a description is needed, because the API can't save a dish without one", function () {
    const dish = { name: "Kottu", description: " ", category: "c1", image: "", price: "9" };
    assert.equal(validateMenuItem(dish).description, "Please describe the dish");
  });
});

suite("Sales numbers", function () {
  const today = new Date("2026-12-21T10:50:00");
  const daysAgo = (days) => new Date(today.getTime() - days * 24 * 3600000).toISOString();
  const kottu = { menu_item: "m1", name: "Kottu", quantity: 2, price: 5 };
  const tea = { menu_item: "m2", name: "Tea", quantity: 5, price: 1 };
  const orders = [
    { status: "PENDING", createdAt: daysAgo(0), total_amount: 10.1, items: [kottu] },
    { status: "DELIVERED", createdAt: daysAgo(0), total_amount: 5.2, items: [tea] },
    { status: "CANCELLED", createdAt: daysAgo(1), total_amount: 99, items: [{ ...tea, quantity: 50 }] },
    { status: "DELIVERED", createdAt: daysAgo(40), total_amount: 10, items: [kottu] },
  ];

  test("every day gets an entry and cancelled orders don't count", function () {
    const days = getDailySales(orders, 7, today);
    assert.lengthOf(days, 7);
    assert.deepEqual(days[6], { date: "2026-12-21", revenue: 15.3, orders: 2 });
    assert.deepEqual(days[5], { date: "2026-12-20", revenue: 0, orders: 0 });
  });

  test("the cards compare the last 30 days with the 30 before", function () {
    const summary = getSummary(orders, today);
    assert.equal(summary.total_orders, 2);
    assert.equal(summary.orders_change, 100);
    assert.equal(summary.revenue_change, 53);
    assert.equal(summary.active_orders, 1);
  });

  test("with no earlier orders there is no percentage", function () {
    assert.isNull(getSummary(orders.slice(0, 2), today).orders_change);
  });

  test("popular items count the portions, not the orders", function () {
    const popular = getPopularItems(orders, 5);
    assert.deepEqual(popular.map((item) => [item.name, item.order_count]), [["Tea", 5], ["Kottu", 4]]);
    assert.lengthOf(getPopularItems(orders, 1), 1);
  });

  test("each range gives the right number of chart points", function () {
    const days = getDailySales([], 365, today).map((day) => ({ ...day, revenue: 100, orders: 2 }));
    assert.lengthOf(groupSales(days, "7D"), 7);
    assert.lengthOf(groupSales(days, "30D"), 30);
    assert.lengthOf(groupSales(days, "90D"), 13);
    assert.lengthOf(groupSales(days, "1Y"), 12);
    assert.equal(groupSales(days, "90D")[0].revenue, 700);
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
