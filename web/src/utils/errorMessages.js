// Turns an error from the API into a sentence we can show the user.
// The backend sends { error: "..." } with a status code (see errorHandler.ts).
// `action` says which form the error came from, because the same status
// code means different things on different pages.

export function getErrorMessage(error, action) {
  const status = error && error.status;
  const serverMessage = (error && error.message) || "";

  // Orders, the basket and deliveries send messages written for the user,
  // like "Beef Burger is currently unavailable". Only the general "Invalid ..."
  // ones and page-not-found errors need better wording.
  if (
    ["cart", "orders", "delivery", "menu", "category"].includes(action) &&
    [400, 404, 409].includes(status) &&
    serverMessage &&
    !/^(invalid|not found|bad request|cannot \w+ \/)/i.test(serverMessage)
  ) {
    return serverMessage.endsWith(".") ? serverMessage : serverMessage + ".";
  }
  if (status === 503 && /restaurant location/i.test(serverMessage)) {
    return "Deliveries aren't set up yet: the restaurant's location is missing in api/.env.";
  }

  // 0 = fetch failed. 502/503/504 = the Vite or Nginx proxy is up but the API is not
  if (status === 0 || status === 502 || status === 503 || status === 504) {
    return "We can't reach the Orderly server. Check your connection and try again.";
  }

  if (status === 400) {
    // The status route reuses the delete route's wording for this check
    if (action === "status" && /own account/i.test(serverMessage)) {
      return "You can't deactivate your own account.";
    }
    // Specific messages the API sends that are safe to show as they are
    if (/already exists|reset token|must be different|cannot delete/i.test(serverMessage)) {
      return serverMessage.endsWith(".") ? serverMessage : serverMessage + ".";
    }
    if (action === "signup") {
      return "Some of your details weren't accepted. Please check the form and try again.";
    }
    if (action === "reset") {
      return "This reset link is invalid or has expired. Please request a new one.";
    }
    if (action === "login") {
      return "Please enter a valid email address and password.";
    }
    if (action === "category") {
      return "That category wasn't accepted. Please check the name, description and image link.";
    }
    if (action === "menu") {
      return "That dish wasn't accepted. Please check the name, description, price and image link.";
    }
    // DELETE /api/users/:id refuses every request for now (a bug in deleteUser)
    if (action === "admin" && /user id or role/i.test(serverMessage)) {
      return "The server can't delete accounts at the moment. You can deactivate this account instead.";
    }
    return "Some of the details weren't accepted. Please check them and try again.";
  }

  if (status === 401) {
    if (action === "login") return "Invalid email or password.";
    if (action === "change-password") return "Your current password is incorrect.";
    return "Your session has ended. Please sign in again.";
  }
  if (status === 403) {
    return "You don't have permission to do that.";
  }
  if (status === 404) {
    if (/user not found/i.test(serverMessage)) return "That user no longer exists.";
    if (action === "admin") return "That user no longer exists.";
    return "That service isn't available right now. Please try again later.";
  }
  if (status === 409) {
    return "An account with this email already exists. Try signing in instead.";
  }
  if (status === 429) {
    return "Too many attempts. Please wait a moment and try again.";
  }
  if (status >= 500 && action === "signup") {
    // Mongo's duplicate key error still ends up as a 500 if two sign ups race
    return "We couldn't create your account. This email may already be registered.";
  }
  if (status >= 500 && action === "category") {
    // The unique index on name turns a duplicate into a 500 for now
    return "We couldn't save this category. A category with this name may already exist.";
  }
  if (status >= 500) {
    return "Something went wrong on our side. Please try again in a moment.";
  }
  return serverMessage || "Something went wrong. Please try again.";
}

// Old name kept so existing imports keep working
export const getAuthErrorMessage = getErrorMessage;
