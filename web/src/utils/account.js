// Small helpers for user objects that come back from the API

// The API's PATCH /users/me response currently includes the password hash.
// Never keep that in the browser (it would end up in localStorage).
export function withoutPassword(user) {
  if (!user) return user;
  const safeUser = { ...user };
  delete safeUser.password;
  return safeUser;
}

// Accounts made before is_active was added have no value, and the API
// treats them as active (the schema default is true)
export function isUserActive(user) {
  return user.is_active !== false;
}
