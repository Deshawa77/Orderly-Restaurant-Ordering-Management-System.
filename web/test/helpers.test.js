// Unit tests for the error message and JWT helpers
import chai from "chai";
import { getAuthErrorMessage } from "../src/utils/errorMessages.js";
import { getTokenPayload, isTokenExpired } from "../src/utils/jwt.js";
import { ApiError } from "../src/services/ApiError.js";

// Builds a fake (unsigned) JWT - enough to test reading the payload
function makeFakeToken(payload) {
  const encode = (object) => Buffer.from(JSON.stringify(object)).toString("base64url");
  return encode({ alg: "HS256", typ: "JWT" }) + "." + encode(payload) + ".signature";
}

suite("getAuthErrorMessage", function () {
  test("shows the invalid credentials message for a 401 on login", function () {
    const error = new ApiError("Invalid email or password", 401);
    chai.assert.equal(getAuthErrorMessage(error, "login"), "Invalid email or password.");
  });

  test("explains a network failure (status 0)", function () {
    const message = getAuthErrorMessage(new ApiError("Network error", 0), "login");
    chai.assert.include(message, "can't reach");
  });

  test("treats a 502 from the proxy as the server being unreachable", function () {
    const message = getAuthErrorMessage(new ApiError("Bad Gateway", 502), "signup");
    chai.assert.include(message, "can't reach");
  });

  test("hints at a duplicate email when sign up fails with a 500", function () {
    const message = getAuthErrorMessage(new ApiError("Internal server error", 500), "signup");
    chai.assert.include(message, "already be registered");
  });

  test("uses a generic message for a 500 on login", function () {
    const message = getAuthErrorMessage(new ApiError("Internal server error", 500), "login");
    chai.assert.include(message, "Something went wrong");
  });
});

suite("JWT helpers", function () {
  test("reads the payload of a token", function () {
    const token = makeFakeToken({ iss: "restaurant-api", sub: "user-1", exp: 2000000000 });
    const payload = getTokenPayload(token);
    chai.assert.equal(payload.sub, "user-1");
    chai.assert.equal(payload.iss, "restaurant-api");
  });

  test("returns null for something that isn't a JWT", function () {
    chai.assert.isNull(getTokenPayload("not-a-token"));
    chai.assert.isNull(getTokenPayload(undefined));
  });

  test("a token is not expired before its exp time", function () {
    // Arrange - token expires one hour after "now"
    const now = Date.UTC(2026, 11, 13, 12, 0, 0);
    const token = makeFakeToken({ sub: "user-1", exp: now / 1000 + 3600 });
    // Act / Assert
    chai.assert.isFalse(isTokenExpired(token, now));
  });

  test("a token is expired after its exp time", function () {
    const now = Date.UTC(2026, 11, 13, 12, 0, 0);
    const token = makeFakeToken({ sub: "user-1", exp: now / 1000 - 1 });
    chai.assert.isTrue(isTokenExpired(token, now));
  });

  test("a token without exp counts as expired", function () {
    chai.assert.isTrue(isTokenExpired(makeFakeToken({ sub: "user-1" })));
  });
});
