import { useState } from "react";
import FoodThumb from "../admin/FoodThumb.jsx";
import { getFoodKind } from "../../utils/foodKind.js";

// The dish's photo, or a drawing when there is no photo or it doesn't load
export default function DishPhoto({ dish, categoryName }) {
  const [failedUrl, setFailedUrl] = useState("");

  if (dish.image && dish.image !== failedUrl) {
    return (
      <span className="dish-photo">
        <img src={dish.image} alt="" loading="lazy" decoding="async" onError={() => setFailedUrl(dish.image)} />
      </span>
    );
  }
  return (
    <span className="dish-photo is-drawing">
      <FoodThumb kind={getFoodKind(dish.name, categoryName || dish.category?.name)} size={112} />
    </span>
  );
}
