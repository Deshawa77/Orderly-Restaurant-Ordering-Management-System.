import { useState } from "react";
import { Link } from "react-router-dom";
import AlertMessage from "../components/auth/AlertMessage.jsx";
import EmptyState from "../components/common/EmptyState.jsx";
import Pager from "../components/common/Pager.jsx";
import OrderCard from "../components/shop/OrderCard.jsx";
import { ArrowRightIcon, BagIcon } from "../components/admin/AdminIcons.jsx";
import { usePageTitle } from "../hooks/usePageTitle.js";
import { useResource } from "../hooks/useResource.js";
import { getOrders } from "../services/orderService.js";
import { getErrorMessage } from "../utils/errorMessages.js";
import { isActiveOrder } from "../utils/orders.js";

// The customer's order history, newest first
export default function OrdersPage() {
  usePageTitle("My orders");
  const [page, setPage] = useState(1);
  const { data, error, loading } = useResource(() => getOrders({ page, limit: 10 }), "page" + page, 15000);

  const orders = data?.orders || [];
  const groups = [
    { title: "In progress", orders: orders.filter(isActiveOrder) },
    { title: "Earlier", orders: orders.filter((order) => !isActiveOrder(order)) },
  ];

  return (
    <main className="page is-narrow">
      <header className="page-head">
        <h1 className="page-title">My orders</h1>
      </header>

      {error && <AlertMessage>{getErrorMessage(error, "orders")}</AlertMessage>}
      {!data && loading && <p className="empty">Loading your orders…</p>}

      {data && orders.length === 0 && (
        <EmptyState
          icon={<BagIcon size={30} />}
          title="No orders yet"
          action={
            <Link className="cta" to="/menu">
              See the menu <ArrowRightIcon size={18} />
            </Link>
          }
        >
          Your first order will show up here, with live tracking.
        </EmptyState>
      )}

      {groups
        .filter((group) => group.orders.length > 0)
        .map((group) => (
          <section key={group.title}>
            <h2 className="section-title is-small">{group.title}</h2>
            <div className="order-list">
              {group.orders.map((order) => (
                <OrderCard key={order._id} order={order} />
              ))}
            </div>
          </section>
        ))}

      <Pager
        pagination={data?.pagination}
        total={data?.pagination.total_orders}
        noun="orders"
        disabled={loading}
        onChange={setPage}
      />
    </main>
  );
}
