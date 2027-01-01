import { Link } from "react-router-dom";
import AlertMessage from "../components/auth/AlertMessage.jsx";
import DishPhoto from "../components/shop/DishPhoto.jsx";
import QuantityStepper from "../components/shop/QuantityStepper.jsx";
import EmptyState from "../components/common/EmptyState.jsx";
import { ArrowRightIcon, BasketIcon } from "../components/admin/AdminIcons.jsx";
import { useCart } from "../hooks/useCart.js";
import { usePageTitle } from "../hooks/usePageTitle.js";
import { getErrorMessage } from "../utils/errorMessages.js";
import { formatMoney } from "../utils/format.js";

// The basket: change quantities, then go to checkout
export default function CartPage() {
  usePageTitle("Basket");
  const cart = useCart();
  const soldOut = cart.items.filter((item) => !item.is_available);
  const canCheckOut = cart.items.length > soldOut.length;

  if (cart.items.length === 0) {
    return (
      <main className="page">
        {cart.error && <AlertMessage>{getErrorMessage(cart.error, "cart")}</AlertMessage>}
        {cart.loading ? (
          <p className="empty">Loading your basket…</p>
        ) : (
          <EmptyState
            icon={<BasketIcon size={30} />}
            title="Your basket is empty"
            action={
              <Link className="cta" to="/menu">
                See the menu <ArrowRightIcon size={18} />
              </Link>
            }
          >
            Add a dish from the menu and it will wait for you here.
          </EmptyState>
        )}
      </main>
    );
  }

  return (
    <main className="page">
      <header className="page-head">
        <h1 className="page-title">Your basket</h1>
        <button type="button" className="btn-link" disabled={cart.busyId !== null} onClick={cart.clear}>
          Empty basket
        </button>
      </header>

      {soldOut.length > 0 && (
        <AlertMessage>
          {soldOut.map((item) => item.menu_item.name).join(", ")} {soldOut.length === 1 ? "is" : "are"} sold out and won't be
          part of your order.
        </AlertMessage>
      )}

      <div className="two-columns">
        <ul className="basket-list">
          {cart.items.map((item) => (
            <li key={item.menu_item._id} className={item.is_available ? "" : "is-sold-out"}>
              <DishPhoto dish={item.menu_item} />
              <div className="basket-body">
                <strong>{item.menu_item.name}</strong>
                <span className="muted small">{formatMoney(item.menu_item.price)} each</span>
              </div>
              {item.is_available ? (
                <>
                  <QuantityStepper
                    name={item.menu_item.name}
                    quantity={item.quantity}
                    busy={cart.busyId !== null}
                    onChange={(quantity) => cart.setQuantity(item.menu_item, quantity)}
                  />
                  <strong className="basket-price">{formatMoney(item.menu_item.price * item.quantity)}</strong>
                </>
              ) : (
                <span className="tag">Sold out</span>
              )}
            </li>
          ))}
        </ul>

        <aside className="side-card" aria-label="Total">
          <p className="summary-total">
            <span>Total</span>
            <strong>{formatMoney(cart.total)}</strong>
          </p>
          <p className="muted small">Choose delivery or pickup in the next step.</p>
          {canCheckOut ? (
            <Link className="cta is-block" to="/checkout">
              Go to checkout <ArrowRightIcon size={18} />
            </Link>
          ) : (
            <button type="button" className="cta is-block" disabled>
              Go to checkout
            </button>
          )}
          <Link className="btn-link" to="/menu">
            Add more dishes
          </Link>
        </aside>
      </div>
    </main>
  );
}
