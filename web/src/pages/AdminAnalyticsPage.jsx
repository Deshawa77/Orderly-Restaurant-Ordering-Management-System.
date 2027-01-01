import { useMemo, useState } from "react";
import AdminHeader from "../components/admin/AdminHeader.jsx";
import StatCard from "../components/admin/StatCard.jsx";
import SalesChart from "../components/admin/SalesChart.jsx";
import PopularItems from "../components/admin/PopularItems.jsx";
import { AnalyticsIcon, DollarIcon, OrdersIcon, StarIcon } from "../components/admin/AdminIcons.jsx";
import AlertMessage from "../components/auth/AlertMessage.jsx";
import { usePageTitle } from "../hooks/usePageTitle.js";
import { useResource } from "../hooks/useResource.js";
import { getOrderHistory } from "../services/orderService.js";
import { getDailySales, getPopularItems, groupSales, toDayKey } from "../utils/analytics.js";
import { getErrorMessage } from "../utils/errorMessages.js";
import { formatMoney, formatNumber } from "../utils/format.js";

const RANGES = [
  { value: "7D", label: "last 7 days", days: 7 },
  { value: "30D", label: "last 30 days", days: 30 },
  { value: "90D", label: "last 90 days", days: 91 },
  { value: "1Y", label: "last 12 months", days: 365 },
];

// Sales for a chosen period and the full best-seller list
export default function AdminAnalyticsPage() {
  usePageTitle("Analytics");
  const [range, setRange] = useState("30D");
  const history = useResource(getOrderHistory, "orders", 60000);
  const { label: rangeLabel, days } = RANGES.find((option) => option.value === range);

  const orderList = history.data?.orders;
  const loaded = Boolean(orderList);
  // The cards, the chart and the best sellers all cover the same period
  const { points, popular } = useMemo(() => {
    const daily = getDailySales(orderList || [], days);
    const inRange = (orderList || []).filter((order) => toDayKey(order.createdAt) >= daily[0].date);
    return { points: groupSales(daily, range), popular: getPopularItems(inRange, 10) };
  }, [orderList, range, days]);

  const revenue = points.reduce((sum, point) => sum + point.revenue, 0);
  const orders = points.reduce((sum, point) => sum + point.orders, 0);

  return (
    <>
      <AdminHeader title="Analytics" subtitle={"How Orderly is doing over the " + rangeLabel + "."} />
      {history.error && <AlertMessage>{getErrorMessage(history.error, "orders")}</AlertMessage>}
      {history.data?.truncated && <p className="muted small">Based on the latest 1,000 orders.</p>}

      <div className="range-tabs is-standalone" role="group" aria-label="Time range">
        {RANGES.map((option) => (
          <button
            key={option.value}
            type="button"
            className={option.value === range ? "is-active" : ""}
            aria-pressed={option.value === range}
            onClick={() => setRange(option.value)}
          >
            {option.value}
          </button>
        ))}
      </div>

      <div className="stat-row">
        <StatCard tone="green" order={0} icon={<DollarIcon size={30} />} label="Revenue" value={loaded ? formatMoney(revenue, false) : "…"}>
          <span className="trend is-info">{rangeLabel}</span>
        </StatCard>
        <StatCard tone="copper" order={1} icon={<OrdersIcon size={30} />} label="Orders" value={loaded ? formatNumber(orders) : "…"}>
          <span className="trend is-info">{rangeLabel}</span>
        </StatCard>
        <StatCard
          tone="blue"
          order={2}
          icon={<AnalyticsIcon size={30} />}
          label="Average order"
          value={loaded ? formatMoney(orders ? revenue / orders : 0) : "…"}
        >
          <span className="trend is-info">revenue ÷ orders</span>
        </StatCard>
        <StatCard tone="gold" order={3} icon={<StarIcon size={30} />} label="Best seller" isText value={popular[0]?.name || (loaded ? "None yet" : "…")}>
          <span className="trend is-info">{popular[0] ? formatNumber(popular[0].order_count) + " sold" : ""}</span>
        </StatCard>
      </div>

      <div className="split-layout is-wide-first">
        <section className="dash-card" aria-labelledby="analytics-sales">
          <div className="dash-card-head">
            <h2 id="analytics-sales">
              <AnalyticsIcon size={22} /> Revenue
            </h2>
          </div>
          <div className={loaded ? "chart-wrap" : "chart-wrap is-loading"}>
            <SalesChart points={points} range={range} />
          </div>
        </section>
        <section className="dash-card" aria-labelledby="analytics-popular">
          <div className="dash-card-head">
            <h2 id="analytics-popular">
              <StarIcon size={22} /> Best sellers
            </h2>
          </div>
          {loaded ? <PopularItems items={popular} /> : <p className="empty">Loading…</p>}
        </section>
      </div>
    </>
  );
}
