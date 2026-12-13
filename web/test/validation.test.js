// Unit tests for the sign up / login validation rules.
// These must agree with the zod schemas in api/src/modules/auth/auth.validation.ts
import chai from "chai";
import {
  validateName,
  validateEmail,
  validatePassword,
  validateConfirmPassword,
  validateSignup,
  validateLogin,
  getPasswordScore,
} from "../src/utils/validation.js";

suite("validateName", function () {
  test("accepts a name with 3 or more characters", function () {
    // Arrange
    const name = "Ann";
    // Act
    const error = validateName(name);
    // Assert
    chai.assert.equal(error, "");
  });

  test("rejects a name shorter than 3 characters", function () {
    chai.assert.equal(validateName("Al"), "Name must be at least 3 characters");
  });

  test("ignores spaces around the name (the API trims it)", function () {
    chai.assert.equal(validateName("  Al  "), "Name must be at least 3 characters");
  });

  test("asks for a name when it is empty", function () {
    chai.assert.equal(validateName("   "), "Please enter your name");
  });
});

suite("validateEmail", function () {
  test("accepts valid email addresses", function () {
    const emails = ["alex@example.com", "first.last@uni.ac.uk", "a+orders@mail.co", "  alex@example.com  "];
    for (const email of emails) {
      chai.assert.equal(validateEmail(email), "", email + " should be valid");
    }
  });

  test("rejects invalid email addresses", function () {
    const emails = ["alex", "alex@", "@example.com", "alex@example", "alex..b@example.com", "alex@example.c"];
    for (const email of emails) {
      chai.assert.equal(validateEmail(email), "Invalid email address", email + " should be invalid");
    }
  });

  test("asks for an email when it is empty", function () {
    chai.assert.equal(validateEmail(""), "Please enter your email address");
  });
});

suite("validatePassword", function () {
  test("accepts a password that meets every rule", function () {
    chai.assert.equal(validatePassword("Orderly#2026"), "");
  });

  test("rejects a password shorter than 8 characters", function () {
    chai.assert.equal(validatePassword("Ab1!"), "Password must be at least 8 characters");
  });

  test("needs an uppercase letter", function () {
    chai.assert.equal(validatePassword("orderly#2026"), "Password must contain at least one uppercase letter");
  });

  test("needs a lowercase letter", function () {
    chai.assert.equal(validatePassword("ORDERLY#2026"), "Password must contain at least one lowercase letter");
  });

  test("needs a number", function () {
    chai.assert.equal(validatePassword("Orderly#Food"), "Password must contain at least one number");
  });

  test("needs a special character", function () {
    chai.assert.equal(validatePassword("Orderly2026"), "Password must contain at least one special character");
  });

  test("counts how many rules are met", function () {
    chai.assert.equal(getPasswordScore(""), 0);
    chai.assert.equal(getPasswordScore("abc"), 1);
    chai.assert.equal(getPasswordScore("Orderly#2026"), 5);
  });
});

suite("validateConfirmPassword", function () {
  test("passes when both passwords match", function () {
    chai.assert.equal(validateConfirmPassword("Orderly#2026", "Orderly#2026"), "");
  });

  test("fails when the passwords are different", function () {
    chai.assert.equal(validateConfirmPassword("Orderly#2026", "Orderly#2025"), "Passwords do not match");
  });
});

suite("validateSignup / validateLogin", function () {
  test("returns no errors for a valid sign up form", function () {
    const values = {
      name: "Alex Perera",
      email: "alex@example.com",
      password: "Orderly#2026",
      confirmPassword: "Orderly#2026",
    };
    chai.assert.deepEqual(validateSignup(values), {});
  });

  test("returns an error for every bad sign up field", function () {
    const values = { name: "", email: "nope", password: "short", confirmPassword: "" };
    const errors = validateSignup(values);
    chai.assert.hasAllKeys(errors, ["name", "email", "password", "confirmPassword"]);
  });

  test("login only needs a valid email and any password", function () {
    chai.assert.deepEqual(validateLogin({ email: "alex@example.com", password: "x" }), {});
  });

  test("login requires a password", function () {
    const errors = validateLogin({ email: "alex@example.com", password: "" });
    chai.assert.equal(errors.password, "Password is required");
  });
});
