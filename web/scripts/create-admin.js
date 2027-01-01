// npm run create-admin
//
// Creates (or checks) the admin account described in web/.env:
//   ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD
// It runs in Node, not in the browser, so the password never ends up in
// the React bundle. It talks to the API the same way the app does.
//
// The API gives every new account the CUSTOMER role and has no way to make
// the first admin, so if the account isn't an admin yet this script prints
// the one MongoDB command that promotes it. After that, admins can change
// anyone's role from the Users page.

import { callApi, getApiUrl, loadEnv, showError } from "./api.js";
import { validateEmail, validateName, validatePassword } from "../src/utils/validation.js";

loadEnv();

const name = (process.env.ADMIN_NAME || "").trim();
const email = (process.env.ADMIN_EMAIL || "").trim();
const password = process.env.ADMIN_PASSWORD || "";
const apiUrl = getApiUrl();
const webUrl = "http://localhost:" + (process.env.WEB_PORT || "5173");

// Same rules as the sign up form, so the API won't reject the details
const problems = [validateName(name), validateEmail(email), validatePassword(password)].filter(Boolean);
if (password === "change-me") problems.push("ADMIN_PASSWORD is still the placeholder from .env.example");
if (problems.length > 0) {
  console.error("Please fix the ADMIN_ values in web/.env:");
  problems.forEach((problem) => console.error("  - " + problem));
  process.exit(1);
}

async function main() {
  console.log("Checking the admin account " + email + " on " + apiUrl);

  // 1. Try to sign in. If that fails, the account probably doesn't exist yet.
  let session = await callApi("/auth/login", { method: "POST", body: { email, password } });

  if (session.status === 401) {
    console.log("No account could sign in with these details, so creating one...");
    session = await callApi("/auth/signup", { method: "POST", body: { name, email, password } });
    if (session.status >= 500) {
      console.error(
        "Sign up failed. An account with this email probably exists already but with a\n" +
          "different password. Put the right password in web/.env (or use another email)."
      );
      process.exitCode = 1;
      return;
    }
  }

  if (session.status !== 200 && session.status !== 201) {
    console.error("The API answered " + session.status + ": " + (session.data.error || "unknown error"));
    process.exitCode = 1;
    return;
  }

  // 2. Login doesn't return the role, so ask for the full profile
  const token = session.data.access_token;
  const profile = await callApi("/users/me", { token });
  const user = profile.data.user;

  // 3. Sign this script's session out again
  await callApi("/auth/logout", { method: "POST", token, cookie: session.cookie });

  if (!user) {
    console.error("Signed in but couldn't load the profile (status " + profile.status + ").");
    process.exitCode = 1;
    return;
  }

  if (user.role === "ADMIN") {
    console.log("Done: " + user.email + " is an admin.");
    if (user.is_active === false) {
      console.log("Note: this account is deactivated. Another admin needs to activate it.");
    }
    console.log("Sign in at " + webUrl + "/login and you'll land on the admin dashboard.");
    return;
  }

  console.log("\nThe account exists but its role is " + user.role + ".");
  console.log("The API can't create the first admin, so promote it once in MongoDB:\n");
  console.log(
    '  mongosh "<MONGODB_URI from api/.env>" --eval \'db.users.updateOne({ email: "' +
      user.email +
      '" }, { $set: { role: "ADMIN" } })\''
  );
  console.log("\nThen run npm run create-admin again to check.");
}

main().catch(showError);
