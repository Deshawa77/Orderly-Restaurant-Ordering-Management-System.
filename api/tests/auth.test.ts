import { describe, it, expect, beforeAll } from "vitest";
import { makeJWT, validateJWT, extractBearerToken } from "../src/middleware/authenticate.ts";
import { hashPassword, checkPasswordHash } from "../src/modules/auth/auth.controller.ts";

describe("Password Hashing", () => {
  const password1 = "correctPassword123!";
  const password2 = "anotherPassword456!";
  let hash1: string;
  let hash2: string;

  beforeAll(async () => {
    hash1 = await hashPassword(password1);
    hash2 = await hashPassword(password2);
  });

  it("should return true for the correct password", async () => {
    const result = await checkPasswordHash(password1, hash1);
    expect(result).toBe(true);
  });
});

describe("JWT", () => {
  const user_id = "675c9a2f8e1234567890abcd";
  const session_id = "abcdef1234567890abcdef1234567890";
  const secret = "test_secret";

  it("should return the correct user ID and session ID for a valid token", () => {
    const token = makeJWT(user_id, session_id, 3600, secret);

    const result = validateJWT(token, secret);

    expect(result).toEqual({
      user_id,
      session_id,
    });
  });

  it("should reject an invalid token", () => {
    expect(() => validateJWT("invalid_token", secret)).toThrow();
  });

  it("should reject a token signed with a different secret", () => {
    const token = makeJWT(user_id, session_id, 3600, secret);

    expect(() => validateJWT(token, "wrong_secret")).toThrow();
  });
});

describe("Extracting Bearer Token", () => {
  const BearerToken1 = "Bearer 12hid0u2000091ii";
  const BearerToken2 = "thid0098wu202892";
  const BearerToken3 = "";

  it("should return the token for a valid Bearer header", () => {
    const token = extractBearerToken(BearerToken1);

    expect(token).toBe("12hid0u2000091ii");
  });

  it("should throw an error when the Bearer prefix is missing", () => {
    expect(() => extractBearerToken(BearerToken2)).toThrow();
  });

  it("should throw an error when the token is empty", () => {
    expect(() => extractBearerToken(BearerToken3)).toThrow();
  });
});
