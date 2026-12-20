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

  let pictureError = "";
  const picture = values.profilePicture.trim();
  if (picture.length > 0 && !/^https?:\/\/\S+\.\S+/.test(picture)) {
    pictureError = "Please enter a full image link starting with http:// or https://";
  }

  return onlyErrors({ name: nameError, profilePicture: pictureError });
}
