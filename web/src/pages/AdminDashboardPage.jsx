import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import AlertMessage from "../components/auth/AlertMessage.jsx";
import AdminHeader from "../components/admin/AdminHeader.jsx";
import StatCard, { Trend } from "../components/admin/StatCard.jsx";
import SalesChart from "../components/admin/SalesChart.jsx";
import PopularItems from "../components/admin/PopularItems.jsx";
import OrderStatusBadge from "../components/admin/OrderStatusBadge.jsx";
import {
  AnalyticsIcon,
  ArrowRightIcon,
  BikeIcon,
  BoltIcon,
  CategoriesIcon,
  ClockIcon,
  DollarIcon,
  MenuIcon,
  OrdersIcon,
  StarIcon,
  UsersIcon,
  UtensilsIcon,
} from "../components/admin/AdminIcons.jsx";
import { useAuth } from "../hooks/useAuth.js";
import { useCountUp } from "../hooks/useCountUp.js";
import { usePageTitle } from "../hooks/usePageTitle.js";
import { useResource } from "../hooks/useResource.js";
import { getUsers } from "../services/userService.js";
import { getOrderHistory } from "../services/orderService.js";
import { getDailySales, getPopularItems, getSummary, groupSales } from "../utils/analytics.js";
import { formatMoney, formatNumber, formatTimeAgo } from "../utils/format.js";
import { getOrderCode } from "../utils/orders.js";
import venuePhoto from "../assets/venue-dining.webp";

const SALES_RANGES = ["7D", "30D", "90D", "1Y"];

// Customer numbers from GET /api/users?role=CUSTOMER. Everything else on the
// page is added up from the orders of the last year (utils/analytics.js).
async function loadCustomers() {
  const data = await getUsers({ role: "CUSTOMER", sort_by: "createdAt", sort_order: "desc", limit: 100 });
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const newThisMonth = data.users.filter((user) => new Date(user.createdAt) >= monthStart).length;
  return { total: data.pagination.total_users, newThisMonth };
}

export default function AdminDashboardPage() {
  usePageTitle("Admin dashboard");
  const { user } = useAuth();
  const [range, setRange] = useState("30D");
  // Each part fails on its own, so one problem doesn't blank the whole page
  const history = useResource(getOrderHistory, "orders", 30000);
  const customerData = useResource(loadCustomers, "customers");

  const orders = history.data?.orders;
  const customers = customerData.data;
  const summary = useMemo(() => orders && getSummary(orders), [orders]);
  const popular = useMemo(() => orders && getPopularItems(orders, 4), [orders]);
  const points = useMemo(() => (orders ? groupSales(getDailySales(orders, 365), range) : []), [orders, range]);
  const errors = [history.error && "orders", customerData.error && "customers"].filter(Boolean);

  // The four card numbers count up when they load (instant with reduced motion)
  const ordersShown = useCountUp(summary?.total_orders);
  const revenueShown = useCountUp(summary?.total_revenue);
  const customersShown = useCountUp(customers?.total);
  const activeShown = useCountUp(summary?.active_orders);

  const firstName = user.name.split(" ")[0];

  return (
    <>
      <AdminHeader title="Dashboard" subtitle={`Welcome back, ${firstName}!`} />

      {errors.length > 0 && (
        <AlertMessage>Couldn't load the {errors.join(", ")}. Check that the API is running.</AlertMessage>
      )}

      <div className="stat-row">
        <StatCard
          tone="copper"
          order={0}
          icon={<OrdersIcon size={30} />}
          label="Orders (30 days)"
          value={summary ? formatNumber(Math.round(ordersShown)) : "…"}
        >
          {summary && <Trend change={summary.orders_change} />}
        </StatCard>
        <StatCard
          tone="green"
          order={1}
          icon={<DollarIcon size={30} />}
          label="Revenue (30 days)"
          value={summary ? formatMoney(revenueShown, false) : "…"}
        >
          {summary && <Trend change={summary.revenue_change} />}
        </StatCard>
        <StatCard
          tone="gold"
          order={2}
          icon={<UsersIcon size={30} />}
          label="Total Customers"
          value={customers ? formatNumber(Math.round(customersShown)) : "…"}
        >
          {customers && (
            <span className="trend">
              <b>+{customers.newThisMonth === 100 ? "100+" : customers.newThisMonth}</b> new this month
            </span>
          )}
        </StatCard>
        <StatCard
          tone="blue"
          order={3}
          icon={<MenuIcon size={30} />}
          label="Active Orders"
          value={summary ? Math.round(activeShown) : "…"}
        >
          <span className="trend is-info">
            <ClockIcon size={15} /> In Progress
          </span>
        </StatCard>
      </div>

      <div className="dash-row is-middle">
        <section className="dash-card dash-reveal" style={{ "--i": 4 }} aria-labelledby="sales-heading">
          <div className="dash-card-head">
            <h2 id="sales-heading">
              <AnalyticsIcon size={22} /> Sales Overview
            </h2>
            <div className="range-tabs" role="group" aria-label="Time range">
              {SALES_RANGES.map((option) => (
                <button
                  key={option}
                  type="button"
                  className={option === range ? "is-active" : ""}
                  aria-pressed={option === range}
                  onClick={() => setRange(option)}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
          <div className={orders ? "chart-wrap" : "chart-wrap is-loading"} aria-busy={!orders}>
            <SalesChart points={points} range={range} />
          </div>
          {history.data?.truncated && <p className="muted small">Based on the latest 1,000 orders.</p>}
        </section>

        <section className="dash-card dash-reveal" style={{ "--i": 5 }} aria-labelledby="recent-heading">
          <div className="dash-card-head">
            <h2 id="recent-heading">
              <ClockIcon size={22} /> Recent Orders
            </h2>
            <Link className="view-all" to="/admin/orders">
              View All <ArrowRightIcon size={16} />
            </Link>
          </div>
          <div className="table-wrap">
            <table className="orders-table">
              <thead>
                <tr>
                  <th scope="col">Order #</th>
                  <th scope="col">Customer</th>
                  <th scope="col">Total</th>
                  <th scope="col">Status</th>
                  <th scope="col">Time</th>
                </tr>
              </thead>
              <tbody>
                {(orders || []).slice(0, 5).map((order) => (
                  <tr key={order._id}>
                    <td className="order-number">{getOrderCode(order)}</td>
                    <td>{order.user?.name || "Deleted account"}</td>
                    <td>{formatMoney(order.total_amount)}</td>
                    <td>
                      <OrderStatusBadge order={order} />
                    </td>
                    <td className="muted">{formatTimeAgo(order.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!orders && !history.error && <p className="empty">Loading orders…</p>}
            {orders && orders.length === 0 && <p className="empty">No orders yet.</p>}
          </div>
        </section>
      </div>

      <div className="dash-row is-bottom">
        <section className="dash-card dash-reveal" style={{ "--i": 6 }} aria-labelledby="popular-heading">
          <div className="dash-card-head">
            <h2 id="popular-heading">
              <StarIcon size={22} /> Popular Menu Items
            </h2>
          </div>
          {popular ? <PopularItems items={popular} /> : <p className="empty">Loading orders…</p>}
        </section>

        <section className="dash-card dash-reveal" style={{ "--i": 7 }} aria-labelledby="actions-heading">
          <div className="dash-card-head">
            <h2 id="actions-heading">
              <BoltIcon size={22} /> Quick Actions
            </h2>
          </div>
          <div className="quick-grid">
            <Link className="quick-action tone-copper" data-tilt to="/admin/orders">
              <MenuIcon size={28} />
              Manage Orders
            </Link>
            <Link className="quick-action tone-blue" data-tilt to="/admin/menu">
              <UtensilsIcon size={28} />
              Manage Menu
            </Link>
            <Link className="quick-action tone-green" data-tilt to="/admin/categories">
              <CategoriesIcon size={28} />
              Categories
            </Link>
            <Link className="quick-action tone-gold" data-tilt to="/admin/deliveries">
              <BikeIcon size={28} />
              Deliveries
            </Link>
          </div>
        </section>

        {/* Photo of the dining room behind the text. A dark gradient over the
            photo keeps the words readable; the photo slowly zooms and moves
            against the tilt so it looks deeper than the card. */}
        <section className="promo-card dash-reveal" style={{ "--i": 8 }} aria-labelledby="promo-heading" data-tilt>
          <div className="promo-photo" aria-hidden="true">
            <img src={venuePhoto} alt="" width="760" height="1056" loading="lazy" decoding="async" />
          </div>
          <div className="promo-content">
            <span className="promo-icon">
              <UtensilsIcon size={30} />
            </span>
            <h2 id="promo-heading">
              Good Food.
              <br />
              <em>Happy Customers.</em>
            </h2>
            <p>Keep serving excellence!</p>
            <Link className="promo-button" to="/admin/analytics">
              View Analytics <ArrowRightIcon size={16} />
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}
