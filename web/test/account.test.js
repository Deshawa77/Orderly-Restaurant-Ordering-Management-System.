// Unit tests for the rules added with the second backend update
// (auth.validation.ts password_schema, users.validation.ts, rolePermissions.ts)
import chai from "chai";
import {
  validateName,
  validateEmail,
  validatePassword,
  isValidResetToken,
  validateResetPassword,
  validateChangePassword,
  validateProfile,
} from "../src/utils/validation.js";
import { hasPermission } from "../src/utils/permissions.js";
import { getErrorMessage } from "../src/utils/errorMessages.js";
import { ApiError } from "../src/services/ApiError.js";

suite("Updated password and length rules", function () {
  test("a space does not count as the special character", function () {
    chai.assert.equal(
      validatePassword("Orderly 2026"),
      "Password must contain at least one special character"
    );
  });

  test("a password longer than 128 characters is rejected", function () {
    const longPassword = "Aa1!" + "x".repeat(125);
    chai.assert.equal(validatePassword(longPassword), "Password must not exceed 128 characters");
  });

  test("a name longer than 100 characters is rejected", function () {
    chai.assert.equal(validateName("a".repeat(101)), "Name must not exceed 100 characters");
  });

  test("an email longer than 254 characters is rejected", function () {
    const email = "a".repeat(250) + "@x.com";
    chai.assert.equal(validateEmail(email), "Email address is too long");
  });
});

suite("Reset password", function () {
  test("accepts a 64 character hex token", function () {
    chai.assert.isTrue(isValidResetToken("a1".repeat(32)));
  });

  test("rejects missing, short or non-hex tokens", function () {
    chai.assert.isFalse(isValidResetToken(null));
    chai.assert.isFalse(isValidResetToken("abc123"));
    chai.assert.isFalse(isValidResetToken("z".repeat(64)));
  });

  test("new password and confirmation must match", function () {
    const errors = validateResetPassword({ newPassword: "Orderly#2026", confirmPassword: "Orderly#2025" });
    chai.assert.deepEqual(errors, { confirmPassword: "Passwords do not match" });
  });
});

suite("Change password", function () {
  test("needs the current password", function () {
    const errors = validateChangePassword({
      currentPassword: "",
      newPassword: "Orderly#2026",
      confirmPassword: "Orderly#2026",
    });
    chai.assert.equal(errors.currentPassword, "Current password is required");
  });

  test("the new password must be different (change_password_schema refine)", function () {
    const errors = validateChangePassword({
      currentPassword: "Orderly#2026",
      newPassword: "Orderly#2026",
      confirmPassword: "Orderly#2026",
    });
    chai.assert.equal(errors.newPassword, "New password must be different");
  });

  test("passes with valid values", function () {
    const errors = validateChangePassword({
      currentPassword: "Old#Pass1",
      newPassword: "Orderly#2026",
      confirmPassword: "Orderly#2026",
    });
    chai.assert.deepEqual(errors, {});
  });
});

suite("Profile form", function () {
  test("name must be 50 characters or fewer", function () {
    const errors = validateProfile({ name: "a".repeat(51), profilePicture: "" });
    chai.assert.equal(errors.name, "Name must not exceed 50 characters");
  });

  test("picture must be a link when given", function () {
    const errors = validateProfile({ name: "Alex", profilePicture: "my-photo.jpg" });
    chai.assert.property(errors, "profilePicture");
  });

  test("an empty picture is fine", function () {
    chai.assert.deepEqual(validateProfile({ name: "Alex", profilePicture: "" }), {});
  });
});

suite("Role permissions", function () {
  test("only ADMIN can manage users", function () {
    chai.assert.isTrue(hasPermission("ADMIN", "USER_MANAGE"));
    chai.assert.isFalse(hasPermission("CUSTOMER", "USER_MANAGE"));
    chai.assert.isFalse(hasPermission("STAFF", "USER_MANAGE"));
    chai.assert.isFalse(hasPermission("KITCHEN_STAFF", "USER_MANAGE"));
  });

  test("an unknown or missing role has no permissions", function () {
    chai.assert.isFalse(hasPermission(undefined, "MENU_VIEW"));
    chai.assert.isFalse(hasPermission("CHEF", "MENU_VIEW"));
  });
});

suite("Error messages for the new pages", function () {
  test("shows the API's duplicate email message on sign up (400)", function () {
    const error = new ApiError(
      "An account with this email already exists. Please log in using your existing method.",
      400
    );
    chai.assert.include(getErrorMessage(error, "signup"), "already exists");
  });

  test("a 401 on change password means the current password is wrong", function () {
    const error = new ApiError("Invalid password", 401);
    chai.assert.equal(getErrorMessage(error, "change-password"), "Your current password is incorrect.");
  });

  test("a 400 on reset password means the link is bad", function () {
    const error = new ApiError("Invalid password reset data", 400);
    chai.assert.include(getErrorMessage(error, "reset"), "invalid or has expired");
  });

  test("a 403 explains the missing permission", function () {
    const error = new ApiError("Forbidden: Insufficient permissions", 403);
    chai.assert.include(getErrorMessage(error, "admin"), "permission");
  });
});
