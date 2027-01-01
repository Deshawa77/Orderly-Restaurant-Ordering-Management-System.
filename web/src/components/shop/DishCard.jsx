import DishPhoto from "./DishPhoto.jsx";
import QuantityStepper from "./QuantityStepper.jsx";
import { PlusIcon } from "../admin/AdminIcons.jsx";
import { useCart } from "../../hooks/useCart.js";
import { formatMoney } from "../../utils/format.js";

// One dish on the menu. Customers can add it to their basket from here;
// other roles only see it.
export default function DishCard({ dish, order = 0 }) {
  const cart = useCart();
  const quantity = cart.getQuantity(dish._id);
  const busy = cart.busyId !== null;

  return (
    <article className={dish.is_available ? "dish-card" : "dish-card is-sold-out"} style={{ "--i": Math.min(order, 11) }}>
      <DishPhoto dish={dish} />
      <div className="dish-body">
        <h3>{dish.name}</h3>
        <p>{dish.description}</p>
        <div className="dish-foot">
          <strong className="dish-price">{formatMoney(dish.price)}</strong>
          {!dish.is_available && <span className="tag">Sold out</span>}
          {dish.is_available && cart.enabled && quantity === 0 && (
            <button
              type="button"
              className="add-button"
              disabled={busy}
              aria-label={`Add ${dish.name} to your basket`}
              onClick={() => cart.setQuantity(dish, 1)}
            >
              <PlusIcon size={17} /> Add
            </button>
          )}
          {dish.is_available && cart.enabled && quantity > 0 && (
            <QuantityStepper
              name={dish.name}
              quantity={quantity}
              busy={busy}
              onChange={(next) => cart.setQuantity(dish, next)}
            />
          )}
        </div>
      </div>
    </article>
  );
}
