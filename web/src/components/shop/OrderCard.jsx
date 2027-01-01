import { Link } from "react-router-dom";
import OrderStatusBadge from "../admin/OrderStatusBadge.jsx";
import { ArrowRightIcon, BagIcon, BikeIcon } from "../admin/AdminIcons.jsx";
import { formatMoney, formatTimeAgo } from "../../utils/format.js";
import { describeItems, getOrderCode, isActiveOrder } from "../../utils/orders.js";

// One of the customer's orders, linking to its tracking page
export default function OrderCard({ order }) {
  const isPickup = order.order_type === "PICKUP";

  return (
    <Link className={isActiveOrder(order) ? "order-card is-active" : "order-card"} to={"/orders/" + order._id}>
      <span className="order-card-icon">{isPickup ? <BagIcon size={22} /> : <BikeIcon size={22} />}</span>
      <span className="order-card-body">
        <span className="order-card-top">
          <strong>{getOrderCode(order)}</strong>
          <OrderStatusBadge order={order} />
        </span>
        <span className="order-card-items">{describeItems(order.items)}</span>
        <span className="muted small">
          {isPickup ? "Pickup" : "Delivery"} · {formatTimeAgo(order.createdAt)}
        </span>
      </span>
      <span className="order-card-end">
        <strong>{formatMoney(order.total_amount)}</strong>
        <ArrowRightIcon size={18} />
      </span>
    </Link>
  );
}
