import { useEffect, useState } from "react";
import AdminHeader from "../components/admin/AdminHeader.jsx";
import StatCard from "../components/admin/StatCard.jsx";
import SalesChart from "../components/admin/SalesChart.jsx";
import PopularItems from "../components/admin/PopularItems.jsx";
import { AnalyticsIcon, DollarIcon, OrdersIcon, StarIcon } from "../components/admin/AdminIcons.jsx";
import AlertMessage from "../components/auth/AlertMessage.jsx";
import { usePageTitle } from "../hooks/usePageTitle.js";
import { getSalesOverview } from "../services/orderService.js";
import { getPopularItems } from "../services/menuService.js";
import { getErrorMessage } from "../utils/errorMessages.js";
import { formatMoney, formatNumber } from "../utils/format.js";

const RANGES = [
  { value: "7D", label: "last 7 days" },
  { value: "30D", label: "last 30 days" },
  { value: "90D", label: "last 90 days" },
  { value: "1Y", label: "last 12 months" },
];

// Sales for a chosen period and the full best-seller list
export default function AdminAnalyticsPage() {
  usePageTitle("Analytics");
  const [range, setRange] = useState("30D");
  const [sales, setSales] = useState({ range: "", points: [] });
  const [popular, setPopular] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;
    getSalesOverview(range)
      .then((data) => {
        if (!ignore) setSales(data);
      })
      .catch((loadError) => {
        if (ignore) return;
        setSales({ range, points: [] });
        setError(getErrorMessage(loadError, "orders"));
      });
    return () => {
      ignore = true;
    };
  }, [range]);

  useEffect(() => {
    let ignore = false;
    getPopularItems(10)
      .then((data) => {
        if (!ignore) setPopular(data.items);
      })
      .catch((loadError) => {
        if (!ignore) setError(getErrorMessage(loadError, "menu"));
      });
    return () => {
      ignore = true;
    };
  }, []);

  const loaded = sales.range === range;
  const revenue = sales.points.reduce((sum, point) => sum + point.revenue, 0);
  const orders = sales.points.reduce((sum, point) => sum + point.orders, 0);
  const rangeLabel = RANGES.find((option) => option.value === range).label;

  return (
    <>
      <AdminHeader title="Analytics" subtitle={"How Orderly is doing over the " + rangeLabel + "."} sampleData />
      <AlertMessage>{error}</AlertMessage>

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
          value={loaded && orders ? formatMoney(revenue / orders) : "…"}
        >
          <span className="trend is-info">revenue ÷ orders</span>
        </StatCard>
        <StatCard tone="gold" order={3} icon={<StarIcon size={30} />} label="Best seller" isText value={popular && popular[0] ? popular[0].name : "…"}>
          <span className="trend is-info">{popular && popular[0] ? formatNumber(popular[0].order_count) + " orders" : ""}</span>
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
            <SalesChart points={sales.points} range={sales.range} />
          </div>
        </section>
        <section className="dash-card" aria-labelledby="analytics-popular">
          <div className="dash-card-head">
            <h2 id="analytics-popular">
              <StarIcon size={22} /> Best sellers
            </h2>
          </div>
          {popular ? <PopularItems items={popular} /> : <p className="empty">Loading…</p>}
        </section>
      </div>
    </>
  );
}
