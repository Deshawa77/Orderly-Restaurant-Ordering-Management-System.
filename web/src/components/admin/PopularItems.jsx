import FoodThumb from "./FoodThumb.jsx";
import { TrashIcon } from "./AdminIcons.jsx";
import { formatNumber } from "../../utils/format.js";

// Best-selling dishes with a bar showing how they compare.
// Pass onDelete to show a delete button on each row.
export default function PopularItems({ items, onDelete }) {
  if (items.length === 0) {
    return <p className="empty">No menu items yet.</p>;
  }

  const most = Math.max(...items.map((item) => item.order_count), 1);

  return (
    <ul className="popular-list">
      {items.map((item) => (
        <li key={item._id}>
          <FoodThumb kind={item.kind} size={44} />
          <div className="popular-body">
            <div className="popular-row">
              <span className="popular-name">{item.name}</span>
              <span className="popular-count">{formatNumber(item.order_count)} orders</span>
            </div>
            <div className="popular-bar" aria-hidden="true">
              <span style={{ width: (item.order_count / most) * 100 + "%" }} />
            </div>
          </div>
          {onDelete && (
            <button
              type="button"
              className="icon-button is-danger"
              aria-label={"Delete " + item.name + " from the menu"}
              title="Delete menu item"
              onClick={() => onDelete(item)}
            >
              <TrashIcon size={17} />
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
