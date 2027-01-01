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
  dishNameMin: 2,
  dishNameMax: 50,
  dishDescriptionMax: 200,
  addressMax: 100,
  cityMax: 50,
  postalCodeMax: 10,
  notesMax: 500,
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

// create_category_schema: name 2-50 characters,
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

// create_menu_schema: name 2-50 characters, a price above 0, a category and an
// optional image URL. The description is required because the database needs it.
export function validateMenuItem(values) {
  const name = values.name.trim();
  let nameError = "";
  if (name.length === 0) nameError = "Please enter the dish name";
  else if (name.length < LIMITS.dishNameMin) nameError = "Name must be at least 2 characters";
  else if (name.length > LIMITS.dishNameMax) nameError = "Name must not exceed 50 characters";

  const description = values.description.trim();
  let descriptionError = "";
  if (description.length === 0) descriptionError = "Please describe the dish";
  else if (description.length > LIMITS.dishDescriptionMax) descriptionError = "Description must not exceed 200 characters";

  let priceError = "";
  const price = values.price.trim();
  if (price.length === 0) priceError = "Please enter a price";
  else if (!/^\d+(\.\d{1,2})?$/.test(price)) priceError = "Enter a price like 9.50";
  else if (Number(price) <= 0 || Number(price) > 1000) priceError = "Price must be between 0.01 and 1000";

  return onlyErrors({
    name: nameError,
    description: descriptionError,
    category: values.category ? "" : "Please choose a category",
    price: priceError,
    image: validateImageLink(values.image),
  });
}

// Between `min` and `max` characters after trimming
function checkLength(value, label, min, max) {
  const length = value.trim().length;
  if (length === 0) return "Please enter " + label;
  if (length < min) return "This is too short";
  if (length > max) return `This must not exceed ${max} characters`;
  return "";
}

// create_order_schema and create_delivery_schema. Pickup orders need no
// address; delivery orders need an address and a pin on the map.
export function validateCheckout(values) {
  const errors = {
    notes: values.notes.trim().length > LIMITS.notesMax ? "Notes must not exceed 500 characters" : "",
  };
  if (values.orderType === "DELIVERY") {
    errors.address = checkLength(values.address, "your address", 2, LIMITS.addressMax);
    errors.city = checkLength(values.city, "your town or city", 2, LIMITS.cityMax);
    if (values.postalCode.trim()) {
      errors.postalCode = checkLength(values.postalCode, "a postal code", 2, LIMITS.postalCodeMax);
    }
    errors.location = values.location ? "" : "Tap the map to show the rider where to come";
  }
  return onlyErrors(errors);
}
