// Client-side validation for the account forms.
// These rules copy the zod schemas in api/src/modules/auth/auth.validation.ts
// and api/src/modules/users/users.validation.ts, so the user sees the exact
// problem before the request is sent. The API only replies with generic
// messages like "Invalid signup data", so checking here first gives much
// better feedback. The server still validates everything again.

// Same pattern zod uses for z.string().email()
const EMAIL_PATTERN =
  /^(?!\.)(?!.*\.\.)([A-Za-z0-9_'+\-.]*)[A-Za-z0-9_+-]@([A-Za-z0-9][A-Za-z0-9-]*\.)+[A-Za-z]{2,}$/;

// Limits from the zod schemas
export const LIMITS = {
  nameMin: 3,
  nameMax: 100,
  profileNameMax: 50, // PATCH /api/users/me allows 1-50 characters
  emailMax: 254,
  passwordMin: 8,
  passwordMax: 128,
  categoryNameMin: 2,
  categoryNameMax: 50,
  categoryDescriptionMax: 200,
};

export const PASSWORD_RULES = [
  {
    id: "length",
    label: "8+ characters",
    message: "Password must be at least 8 characters",
    test: (value) => value.length >= LIMITS.passwordMin,
  },
  {
    id: "upper",
    label: "Uppercase letter",
    message: "Password must contain at least one uppercase letter",
    test: (value) => /[A-Z]/.test(value),
  },
  {
    id: "lower",
    label: "Lowercase letter",
    message: "Password must contain at least one lowercase letter",
    test: (value) => /[a-z]/.test(value),
  },
  {
    id: "number",
    label: "Number",
    message: "Password must contain at least one number",
    test: (value) => /[0-9]/.test(value),
  },
  {
    // A space does not count as a special character (api: /[^A-Za-z0-9\s]/)
    id: "special",
    label: "Special character",
    message: "Password must contain at least one special character",
    test: (value) => /[^A-Za-z0-9\s]/.test(value),
  },
];

export function validateName(name) {
  const trimmed = name.trim();
  if (trimmed.length === 0) {
    return "Please enter your name";
  }
  if (trimmed.length < LIMITS.nameMin) {
    return "Name must be at least 3 characters";
  }
  if (trimmed.length > LIMITS.nameMax) {
    return "Name must not exceed 100 characters";
  }
  return "";
}

export function validateEmail(email) {
  const trimmed = email.trim();
  if (trimmed.length === 0) {
    return "Please enter your email address";
  }
  if (trimmed.length > LIMITS.emailMax) {
    return "Email address is too long";
  }
  if (!EMAIL_PATTERN.test(trimmed)) {
    return "Invalid email address";
  }
  return "";
}

// Returns the message of the first rule the password breaks, or "" if valid
export function validatePassword(password) {
  if (password.length === 0) {
    return "Please choose a password";
  }
  if (password.length > LIMITS.passwordMax) {
    return "Password must not exceed 128 characters";
  }
  for (const rule of PASSWORD_RULES) {
    if (!rule.test(password)) {
      return rule.message;
    }
  }
  return "";
}

// How many of the password rules are met (used for the strength meter)
export function getPasswordScore(password) {
  return PASSWORD_RULES.filter((rule) => rule.test(password)).length;
}

export function validateConfirmPassword(password, confirmPassword) {
  if (confirmPassword.length === 0) {
    return "Please confirm your password";
  }
  if (password !== confirmPassword) {
    return "Passwords do not match";
  }
  return "";
}

// Removes empty messages so an empty object means "no errors"
function onlyErrors(errors) {
  const result = {};
  for (const field in errors) {
    if (errors[field]) {
      result[field] = errors[field];
    }
  }
  return result;
}

export function validateSignup(values) {
  return onlyErrors({
    name: validateName(values.name),
    email: validateEmail(values.email),
    password: validatePassword(values.password),
    confirmPassword: validateConfirmPassword(values.password, values.confirmPassword),
  });
}

export function validateLogin(values) {
  return onlyErrors({
    email: validateEmail(values.email),
    // login_schema only needs a non-empty password
    password: values.password.length === 0 ? "Password is required" : "",
  });
}

export function validateForgotPassword(values) {
  return onlyErrors({ email: validateEmail(values.email) });
}

// Reset tokens are 32 random bytes as hex (reset_password_schema)
export function isValidResetToken(token) {
  return typeof token === "string" && /^[a-f0-9]{64}$/i.test(token);
}

export function validateResetPassword(values) {
  return onlyErrors({
    newPassword: validatePassword(values.newPassword),
    confirmPassword: validateConfirmPassword(values.newPassword, values.confirmPassword),
  });
}

export function validateChangePassword(values) {
  let newPasswordError = validatePassword(values.newPassword);
  if (!newPasswordError && values.newPassword === values.currentPassword) {
    newPasswordError = "New password must be different";
  }
  return onlyErrors({
    currentPassword: values.currentPassword.length === 0 ? "Current password is required" : "",
    newPassword: newPasswordError,
    confirmPassword: validateConfirmPassword(values.newPassword, values.confirmPassword),
  });
}

// profile_update_schema: name 1-50 chars, profile_picture must be a URL
export function validateProfile(values) {
  const name = values.name.trim();
  let nameError = "";
  if (name.length === 0) {
    nameError = "Please enter your name";
  } else if (name.length > LIMITS.profileNameMax) {
    nameError = "Name must not exceed 50 characters";
  }

  return onlyErrors({ name: nameError, profilePicture: validateImageLink(values.profilePicture) });
}

// Optional image link: blank is fine, otherwise it must look like a web address
export function validateImageLink(link) {
  const value = link.trim();
  if (value.length > 0 && !/^https?:\/\/\S+\.\S+/.test(value)) {
    return "Please enter a full image link starting with http:// or https://";
  }
  return "";
}

// create_category_schema (backend/api branch): name 2-50 characters,
// description up to 200 (optional), image must be a URL (optional)
export function validateCategory(values) {
  const name = values.name.trim();
  let nameError = "";
  if (name.length === 0) {
    nameError = "Please enter a category name";
  } else if (name.length < LIMITS.categoryNameMin) {
    nameError = "Name must be at least 2 characters";
  } else if (name.length > LIMITS.categoryNameMax) {
    nameError = "Name must not exceed 50 characters";
  }

  let descriptionError = "";
  if (values.description.trim().length > LIMITS.categoryDescriptionMax) {
    descriptionError = "Description must not exceed 200 characters";
  }

  return onlyErrors({
    name: nameError,
    description: descriptionError,
    image: validateImageLink(values.image),
  });
}

// New order form (sample orders for now): customer name 2-60 characters
// and at least one dish
export function validateOrder(values) {
  const name = values.customerName.trim();
  let nameError = "";
  if (name.length === 0) nameError = "Please enter the customer's name";
  else if (name.length < 2) nameError = "Name must be at least 2 characters";
  else if (name.length > 60) nameError = "Name must not exceed 60 characters";

  return onlyErrors({
    customerName: nameError,
    lines: values.lines.length === 0 ? "Add at least one dish" : "",
  });
}

// Menu item form: name 2-60 characters, a category, and a price above 0
// and up to 1000 with at most two decimal places
export function validateMenuItem(values) {
  const name = values.name.trim();
  let nameError = "";
  if (name.length === 0) nameError = "Please enter the dish name";
  else if (name.length < 2) nameError = "Name must be at least 2 characters";
  else if (name.length > 60) nameError = "Name must not exceed 60 characters";

  let priceError = "";
  const price = values.price.trim();
  if (price.length === 0) priceError = "Please enter a price";
  else if (!/^\d+(\.\d{1,2})?$/.test(price)) priceError = "Enter a price like 9.50";
  else if (Number(price) <= 0 || Number(price) > 1000) priceError = "Price must be between 0.01 and 1000";

  return onlyErrors({
    name: nameError,
    category: values.category ? "" : "Please choose a category",
    price: priceError,
  });
}
