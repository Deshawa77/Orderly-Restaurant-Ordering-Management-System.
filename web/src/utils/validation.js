// Client-side validation for the auth forms.
// These rules copy the zod schemas in api/src/modules/auth/auth.validation.ts
// so the user sees the exact problem before the request is sent. The API
// only replies with a generic "Invalid signup data", so checking here first
// gives much better feedback. The server still validates everything again.

// Same pattern zod uses for z.string().email()
const EMAIL_PATTERN =
  /^(?!\.)(?!.*\.\.)([A-Za-z0-9_'+\-.]*)[A-Za-z0-9_+-]@([A-Za-z0-9][A-Za-z0-9-]*\.)+[A-Za-z]{2,}$/;

export const PASSWORD_RULES = [
  {
    id: "length",
    label: "8+ characters",
    message: "Password must be at least 8 characters",
    test: (value) => value.length >= 8,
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
    id: "special",
    label: "Special character",
    message: "Password must contain at least one special character",
    test: (value) => /[^A-Za-z0-9]/.test(value),
  },
];

export function validateName(name) {
  if (name.trim().length === 0) {
    return "Please enter your name";
  }
  if (name.trim().length < 3) {
    return "Name must be at least 3 characters";
  }
  return "";
}

export function validateEmail(email) {
  const trimmed = email.trim();
  if (trimmed.length === 0) {
    return "Please enter your email address";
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
