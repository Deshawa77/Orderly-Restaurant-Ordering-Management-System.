// Unit tests for the admin helpers (Mocha TDD interface + chai assert)
import chai from "chai";
import { getHomePath, hasPermission } from "../src/utils/permissions.js";
import { ADMIN_FEATURES } from "../src/utils/adminFeatures.js";
import { validateCategory, validateImageLink } from "../src/utils/validation.js";
import { buildQuery } from "../src/utils/query.js";
import { isUserActive, withoutPassword } from "../src/utils/account.js";
import { getErrorMessage } from "../src/utils/errorMessages.js";
import { ApiError } from "../src/services/ApiError.js";

const assert = chai.assert;

suite("Admin landing page", function () {
  test("an admin lands on the admin dashboard", function () {
    assert.equal(getHomePath({ role: "ADMIN" }), "/admin");
  });

  test("every role starts on the page it works with", function () {
    assert.equal(getHomePath({ role: "CUSTOMER" }), "/home");
    assert.equal(getHomePath({ role: "STAFF" }), "/kitchen");
    assert.equal(getHomePath({ role: "KITCHEN_STAFF" }), "/kitchen");
    assert.equal(getHomePath({ role: "RIDER" }), "/rider");
  });

  test("a user without a role (basic login response) lands on home", function () {
    assert.equal(getHomePath({ name: "Sam" }), "/home");
    assert.equal(getHomePath(null), "/home");
  });
});

suite("Admin features list", function () {
  test("every permission listed is one the ADMIN role really has", function () {
    ADMIN_FEATURES.forEach((feature) => {
      feature.permissions.forEach((permission) => {
        assert.isTrue(hasPermission("ADMIN", permission), permission);
      });
    });
  });

  test("customers can order, riders can deliver, and neither can manage", function () {
    assert.isTrue(hasPermission("CUSTOMER", "ORDER_CREATE"));
    assert.isTrue(hasPermission("RIDER", "DELIVERY_UPDATE_OWN"));
    assert.isFalse(hasPermission("RIDER", "ORDER_VIEW_ALL"));
    assert.isFalse(hasPermission("CUSTOMER", "DELIVERY_ASSIGN"));
  });

  test("only admins can manage categories", function () {
    assert.isTrue(hasPermission("ADMIN", "CATEGORY_MANAGE"));
    assert.isFalse(hasPermission("STAFF", "CATEGORY_MANAGE"));
  });
});

suite("Category form rules", function () {
  const valid = { name: "Burgers", description: "", image: "" };

  test("a name with an empty description and image is valid", function () {
    assert.deepEqual(validateCategory(valid), {});
  });

  test("a one letter name is too short", function () {
    assert.equal(validateCategory({ ...valid, name: " B " }).name, "Name must be at least 2 characters");
  });

  test("a name over 50 characters is too long", function () {
    assert.equal(validateCategory({ ...valid, name: "x".repeat(51) }).name, "Name must not exceed 50 characters");
  });

  test("a description over 200 characters is rejected", function () {
    const errors = validateCategory({ ...valid, description: "x".repeat(201) });
    assert.equal(errors.description, "Description must not exceed 200 characters");
  });

  test("the image must be a web link", function () {
    assert.isNotEmpty(validateImageLink("burger.jpg"));
    assert.equal(validateImageLink("https://example.com/burger.jpg"), "");
    assert.equal(validateImageLink("   "), "");
  });
});

suite("Admin helpers", function () {
  test("buildQuery leaves out empty filters", function () {
    assert.equal(buildQuery({ search: "", role: "ADMIN", page: 2, limit: undefined }), "?role=ADMIN&page=2");
    assert.equal(buildQuery({ search: "" }), "");
  });

  test("accounts without is_active count as active", function () {
    assert.isTrue(isUserActive({ name: "Old account" }));
    assert.isTrue(isUserActive({ is_active: true }));
    assert.isFalse(isUserActive({ is_active: false }));
  });

  test("withoutPassword copes with a missing user", function () {
    assert.isNull(withoutPassword(null));
    assert.notProperty(withoutPassword({ name: "A", password: "hash" }), "password");
  });
});

suite("Admin error messages", function () {
  test("a missing route is explained without technical words", function () {
    const message = getErrorMessage(new ApiError("Route not found", 404), "status");
    assert.include(message, "available right now");
  });

  test("a 404 that says User not found is about the user", function () {
    const message = getErrorMessage(new ApiError("User not found", 404), "status");
    assert.equal(message, "That user no longer exists.");
  });

  test("the status self-check gets a clearer message", function () {
    const message = getErrorMessage(new ApiError("You cannot delete your own account", 400), "status");
    assert.equal(message, "You can't deactivate your own account.");
  });

  test("a duplicate category name (500) is explained", function () {
    assert.include(getErrorMessage(new ApiError("Internal Server Error", 500), "category"), "already exist");
  });
});
