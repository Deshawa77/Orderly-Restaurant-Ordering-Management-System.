import { request } from "./api.js";

// Routes from api/src/modules/cart/cart.routes.ts (customers only).
// The cart is saved in the database, so it follows the customer to any device.
// Only GET sends the dishes with their names and prices; the other calls
// answer with ids, so CartContext loads the cart again after each change.

// { items: [{ menu_item, quantity, is_available }], total_amount }
// (total_amount only counts the dishes that are available)
export async function getCart() {
  const data = await request("/cart", { auth: true });
  return data.cart;
}

export function addToCart(menuItemId, quantity) {
  return request("/cart/items", {
    method: "POST",
    auth: true,
    body: { menu_item_id: menuItemId, quantity },
  });
}

export function updateCartItem(menuItemId, quantity) {
  return request("/cart/items/" + menuItemId, { method: "PATCH", auth: true, body: { quantity } });
}

export function removeCartItem(menuItemId) {
  return request("/cart/items/" + menuItemId, { method: "DELETE", auth: true });
}

export function clearCart() {
  return request("/cart", { method: "DELETE", auth: true });
}
