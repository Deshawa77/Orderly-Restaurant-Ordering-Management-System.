// Turns an error from the API into a sentence we can show the user.
// The backend sends { error: "..." } with a status code (see errorHandler.ts).

export function getAuthErrorMessage(error, action) {
  const status = error && error.status;

  // 0 = fetch failed. 502/503/504 = the Vite or Nginx proxy is up but the API is not
  if (status === 0 || status === 502 || status === 503 || status === 504) {
    return "We can't reach the Orderly server. Check your connection and try again.";
  }
  if (status === 400) {
    return action === "signup"
      ? "Some of your details weren't accepted. Please check the form and try again."
      : "Please enter a valid email address and password.";
  }
  if (status === 401) {
    return "Invalid email or password.";
  }
  if (status === 404) {
    return "The sign-in service isn't available right now. Please try again later.";
  }
  if (status === 409) {
    return "An account with this email already exists. Try signing in instead.";
  }
  if (status === 429) {
    return "Too many attempts. Please wait a moment and try again.";
  }
  if (status >= 500 && action === "signup") {
    // The API currently answers a duplicate email with a 500
    // (Mongo's unique index error is not turned into a ConflictError yet)
    return "We couldn't create your account. This email may already be registered.";
  }
  if (status >= 500) {
    return "Something went wrong on our side. Please try again in a moment.";
  }
  return (error && error.message) || "Something went wrong. Please try again.";
}
