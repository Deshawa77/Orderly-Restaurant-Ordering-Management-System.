import { useState } from "react";
import { CartContext } from "./cartContext.js";
import { useAuth } from "../hooks/useAuth.js";
import { useResource } from "../hooks/useResource.js";
import { useToast } from "../hooks/useToast.js";
import { addToCart, clearCart, getCart, removeCartItem, updateCartItem } from "../services/cartService.js";
import { hasPermission } from "../utils/permissions.js";
import { getErrorMessage } from "../utils/errorMessages.js";
import { countItems } from "../utils/orders.js";

const EMPTY_CART = { items: [], total_amount: 0 };

// The customer's basket, shared by the menu, the basket page and the counter
// in the top bar. Only customers have one (CART_MANAGE).
export function CartProvider({ children }) {
  const { user } = useAuth();
  const enabled = hasPermission(user.role, "CART_MANAGE");
  const showToast = useToast();
  const [busyId, setBusyId] = useState(null); // the dish being saved

  const { data, error, loading, reload } = useResource(
    () => (enabled ? getCart() : Promise.resolve(EMPTY_CART)),
    user._id || user.id
  );
  const cart = data || EMPTY_CART;

  // A dish that was deleted from the menu comes back as menu_item: null
  const items = cart.items.filter((item) => item.menu_item);

  // Runs one change, then loads the cart again to get the new total
  async function change(itemId, action) {
    setBusyId(itemId);
    try {
      await action();
      await reload();
      return true;
    } catch (changeError) {
      showToast(getErrorMessage(changeError, "cart"), "error");
      await reload();
      return false;
    } finally {
      setBusyId(null);
    }
  }

  function getQuantity(itemId) {
    const line = items.find((item) => item.menu_item._id === itemId);
    return line ? line.quantity : 0;
  }

  // Sets the quantity of a dish; 0 takes it out of the basket
  function setQuantity(dish, quantity) {
    const current = getQuantity(dish._id);
    return change(dish._id, () => {
      if (quantity <= 0) return removeCartItem(dish._id);
      if (current === 0) return addToCart(dish._id, quantity);
      return updateCartItem(dish._id, quantity);
    });
  }

  const value = {
    enabled,
    items,
    total: cart.total_amount,
    count: countItems(items),
    loading,
    error,
    busyId,
    getQuantity,
    setQuantity,
    clear: () => change("all", clearCart),
    reload,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
