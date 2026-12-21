import { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import AlertMessage from "../components/auth/AlertMessage.jsx";
import AdminHeader from "../components/admin/AdminHeader.jsx";
import StatCard, { Trend } from "../components/admin/StatCard.jsx";
import SalesChart from "../components/admin/SalesChart.jsx";
import PopularItems from "../components/admin/PopularItems.jsx";
import OrderStatusBadge from "../components/admin/OrderStatusBadge.jsx";
import ConfirmDialog from "../components/admin/ConfirmDialog.jsx";
import {
  AnalyticsIcon,
  ArrowRightIcon,
  BoltIcon,
  CategoriesIcon,
  ClockIcon,
  DollarIcon,
  MenuIcon,
  OrdersIcon,
  StarIcon,
  TrashIcon,
  UsersIcon,
  UtensilsIcon,
} from "../components/admin/AdminIcons.jsx";
import { useAuth } from "../hooks/useAuth.js";
import { useConfirmDelete } from "../hooks/useConfirmDelete.js";
import { useCountUp } from "../hooks/useCountUp.js";
import { usePageTitle } from "../hooks/usePageTitle.js";
import { getUsers } from "../services/userService.js";
import { deleteOrder, getOrders, getOrderSummary, getSalesOverview } from "../services/orderService.js";
import { deleteMenuItem, getPopularItems } from "../services/menuService.js";
import { formatMoney, formatNumber, formatTimeAgo } from "../utils/format.js";
import venuePhoto from "../assets/venue-dining.webp";

const SALES_RANGES = ["7D", "30D", "90D", "1Y"];

// Real data: customer numbers (GET /api/users?role=CUSTOMER).
// Sample data for now: orders, revenue, sales and menu items (see config.js).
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
  const { refreshCounts } = useOutletContext();

  const [summary, setSummary] = useState(null);
  const [customers, setCustomers] = useState(null);
  const [recentOrders, setRecentOrders] = useState(null);
  const [popular, setPopular] = useState(null);
  const [range, setRange] = useState("30D");
  const [sales, setSales] = useState({ range: "", points: [] });
  const [reloadCount, setReloadCount] = useState(0);
  const [errors, setErrors] = useState([]);
  const [notice, setNotice] = useState("");

  // Cards, recent orders and popular items. Each part fails on its own, so
  // one missing endpoint doesn't blank the whole dashboard.
  useEffect(() => {
    let ignore = false;
    const failed = [];
    const track = (promise, setter, name) =>
      promise
        .then((value) => {
          if (!ignore) setter(value);
        })
        .catch(() => failed.push(name));

    Promise.all([
      track(getOrderSummary(), setSummary, "order totals"),
      track(loadCustomers(), setCustomers, "customers"),
      track(
        getOrders({ limit: 5, sort_order: "desc" }).then((data) => data.orders),
        setRecentOrders,
        "recent orders"
      ),
      track(
        getPopularItems(4).then((data) => data.items),
        setPopular,
        "popular items"
      ),
    ]).then(() => {
      if (!ignore) setErrors(failed);
    });

    return () => {
      ignore = true;
    };
  }, [reloadCount]);

  // The chart reloads on its own when the 7D / 30D / 90D / 1Y range changes
  useEffect(() => {
    let ignore = false;
    getSalesOverview(range)
      .then((data) => {
        if (!ignore) setSales(data);
      })
      .catch(() => {
        if (!ignore) setSales({ range, points: [] });
      });
    return () => {
      ignore = true;
    };
  }, [range, reloadCount]);

  const removeOrder = useConfirmDelete(async (order) => {
    await deleteOrder(order._id);
    setNotice(`Order #${order.order_number} was deleted.`);
    setReloadCount((count) => count + 1);
    refreshCounts();
  }, "orders");

  const removeItem = useConfirmDelete(async (item) => {
    await deleteMenuItem(item._id);
    setNotice(`${item.name} was removed from the menu.`);
    setReloadCount((count) => count + 1);
  }, "menu");

  // The four card numbers count up when they load (instant with reduced motion)
  const ordersShown = useCountUp(summary?.total_orders);
  const revenueShown = useCountUp(summary?.total_revenue);
  const customersShown = useCountUp(customers?.total);
  const activeShown = useCountUp(summary?.active_orders);

  const firstName = user.name.split(" ")[0];
  const chartLoading = sales.range !== range;

  return (
    <>
      <AdminHeader title="Dashboard" subtitle={`Welcome back, ${firstName}!`} sampleData />

      <AlertMessage type="success">{notice}</AlertMessage>
      {errors.length > 0 && (
        <AlertMessage>Couldn't load the {errors.join(", ")}. Check that the API is running.</AlertMessage>
      )}

      <div className="stat-row">
        <StatCard
          tone="copper"
          order={0}
          icon={<OrdersIcon size={30} />}
          label="Total Orders"
          value={summary ? formatNumber(Math.round(ordersShown)) : "…"}
        >
          {summary && <Trend change={summary.orders_change} />}
        </StatCard>
        <StatCard
          tone="green"
          order={1}
          icon={<DollarIcon size={30} />}
          label="Total Revenue"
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
          <div className={chartLoading ? "chart-wrap is-loading" : "chart-wrap"} aria-busy={chartLoading}>
            <SalesChart points={sales.points} range={sales.range} />
          </div>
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
                  <th scope="col">
                    <span className="visually-hidden">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {(recentOrders || []).map((order) => (
                  <tr key={order._id}>
                    <td className="order-number">#{order.order_number}</td>
                    <td>{order.customer_name}</td>
                    <td>{formatMoney(order.total)}</td>
                    <td>
                      <OrderStatusBadge status={order.status} />
                    </td>
                    <td className="muted">{formatTimeAgo(order.createdAt)}</td>
                    <td className="actions-cell">
                      <button
                        type="button"
                        className="icon-button is-danger"
                        aria-label={"Delete order " + order.order_number}
                        title="Delete order"
                        onClick={() => removeOrder.ask(order)}
                      >
                        <TrashIcon size={17} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!recentOrders && <p className="empty">Loading orders…</p>}
            {recentOrders && recentOrders.length === 0 && <p className="empty">No orders yet.</p>}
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
          {popular ? (
            <PopularItems items={popular} onDelete={removeItem.ask} />
          ) : (
            <p className="empty">Loading menu…</p>
          )}
        </section>

        <section className="dash-card dash-reveal" style={{ "--i": 7 }} aria-labelledby="actions-heading">
          <div className="dash-card-head">
            <h2 id="actions-heading">
              <BoltIcon size={22} /> Quick Actions
            </h2>
          </div>
          <div className="quick-grid">
            <Link className="quick-action tone-copper" data-tilt to="/admin/orders?new=1">
              <MenuIcon size={28} />
              Add New Order
            </Link>
            <Link className="quick-action tone-blue" data-tilt to="/admin/menu">
              <UtensilsIcon size={28} />
              Manage Menu
            </Link>
            <Link className="quick-action tone-green" data-tilt to="/admin/categories">
              <CategoriesIcon size={28} />
              Add Category
            </Link>
            <Link className="quick-action tone-gold" data-tilt to="/admin/users?role=CUSTOMER">
              <UsersIcon size={28} />
              View Customers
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

      <ConfirmDialog
        open={removeOrder.open}
        title="Delete this order?"
        message={
          removeOrder.target &&
          `Order #${removeOrder.target.order_number} for ${removeOrder.target.customer_name} (${formatMoney(
            removeOrder.target.total
          )}) will be removed. This can't be undone.`
        }
        busy={removeOrder.busy}
        error={removeOrder.error}
        onConfirm={removeOrder.confirm}
        onCancel={removeOrder.cancel}
      />
      <ConfirmDialog
        open={removeItem.open}
        title="Delete this menu item?"
        message={removeItem.target && `${removeItem.target.name} will be removed from the menu. This can't be undone.`}
        busy={removeItem.busy}
        error={removeItem.error}
        onConfirm={removeItem.confirm}
        onCancel={removeItem.cancel}
      />
    </>
  );
}
