// npm run seed-demo
//
// Fills an empty database with a demo menu and one demo account per role, so
// the app can be shown and tested. It signs in with the ADMIN_ details from
// web/.env (run "npm run create-admin" first) and only uses the API.
// It only adds what is missing, so running it twice does no harm.
//
// Careful: it writes to whichever database the API is connected to.

import { callApi, getApiUrl, loadEnv, showError } from "./api.js";
import { validatePassword } from "../src/utils/validation.js";

loadEnv();

// Photos from Wikimedia Commons. The authors and licences are in the README.
const PHOTOS = "https://thumb.wikimedia.org/wikipedia/commons/thumb/";

const MENU = [
  {
    name: "Sri Lankan classics",
    description: "The dishes we grew up with",
    image: "a/a3/Chicken_Kottu.jpg/960px-Chicken_Kottu.jpg",
    dishes: [
      ["Chicken kottu", 7.5, "Godamba roti chopped on the hot plate with chicken, egg, leeks and curry gravy.", "a/a3/Chicken_Kottu.jpg/960px-Chicken_Kottu.jpg"],
      ["Lamprais", 9, "Rice, mixed meat curry, frikkadels and brinjal moju, baked in a banana leaf.", "4/43/Lamprais_%28Sri_Lankan_cuisine%29.jpg/960px-Lamprais_%28Sri_Lankan_cuisine%29.jpg"],
      ["Egg hoppers", 4.5, "Three crisp bowl-shaped pancakes with a soft egg and lunu miris.", "6/65/Egg_hoppers_sri_Lanka.jpg/960px-Egg_hoppers_sri_Lanka.jpg"],
      ["String hoppers with kiri hodi", 5, "Steamed rice noodles with a mild coconut milk curry.", "0/03/Idiyappam_and_curry_in_Green_leaf_plate.jpg/960px-Idiyappam_and_curry_in_Green_leaf_plate.jpg"],
    ],
  },
  {
    name: "Seafood",
    description: "From the boats in Dikwella",
    image: "6/69/Sambal_Spicy_Seafood_Fried_Rice_-_Ho_Chiak.jpg/960px-Sambal_Spicy_Seafood_Fried_Rice_-_Ho_Chiak.jpg",
    dishes: [
      ["Spicy seafood fried rice", 10.5, "Prawns and cuttlefish, wok-fried with sambal. Properly hot.", "6/69/Sambal_Spicy_Seafood_Fried_Rice_-_Ho_Chiak.jpg/960px-Sambal_Spicy_Seafood_Fried_Rice_-_Ho_Chiak.jpg"],
      ["Crumbed calamari rings", 8, "Fried until golden, with lime and garlic mayonnaise.", "9/93/Fried_Calamari_Rings.jpg/960px-Fried_Calamari_Rings.jpg"],
    ],
  },
  {
    name: "Burgers and pizza",
    description: "After a long surf",
    image: "5/5a/Cheeseburger_with_fries_-_Massachusetts.jpg/960px-Cheeseburger_with_fries_-_Massachusetts.jpg",
    dishes: [
      ["Cheeseburger and fries", 9.5, "Beef patty, melted cheese, red onion and lettuce, with a pile of fries.", "5/5a/Cheeseburger_with_fries_-_Massachusetts.jpg/960px-Cheeseburger_with_fries_-_Massachusetts.jpg"],
      ["Pizza Margherita", 9, "Tomato, mozzarella and basil on a wood-fired base.", "f/f6/Eataly_Las_Vegas_-_Feb_2019_-_Sarah_Stierch_12.jpg/960px-Eataly_Las_Vegas_-_Feb_2019_-_Sarah_Stierch_12.jpg"],
      ["Beef samosas", 3.5, "Two big ones, with mint chutney.", "6/68/Beef_Samosas_%287558541924%29.jpg/960px-Beef_Samosas_%287558541924%29.jpg"],
    ],
  },
  {
    name: "Sweets",
    description: "There's always room",
    image: "7/7a/Chocolate_brownies_without_table.jpg/960px-Chocolate_brownies_without_table.jpg",
    dishes: [
      ["Chocolate brownies", 4, "Three squares, dark and fudgy.", "7/7a/Chocolate_brownies_without_table.jpg/960px-Chocolate_brownies_without_table.jpg"],
      ["Watalappan", 3.5, "Steamed coconut custard with kithul jaggery and cardamom."],
    ],
  },
  {
    name: "Drinks",
    description: "Cold ones",
    image: "8/80/A_cold_coffee_of_Salem.jpg/960px-A_cold_coffee_of_Salem.jpg",
    dishes: [
      ["Iced coffee", 3, "Strong, milky and sweet, the Sri Lankan way.", "8/80/A_cold_coffee_of_Salem.jpg/960px-A_cold_coffee_of_Salem.jpg"],
      ["Fresh mango juice", 3, "Just mango, blended with ice.", "a/a0/Glasses_of_Mango_juice.jpg/960px-Glasses_of_Mango_juice.jpg"],
      ["Lime and mint soda", 2.5, "Squeezed when you order it."],
    ],
  },
];

const ACCOUNTS = [
  { name: "Nethmi Silva", email: "customer@orderly.test", role: "CUSTOMER" },
  { name: "Ruwan Jayasuriya", email: "kitchen@orderly.test", role: "KITCHEN_STAFF" },
  { name: "Kasun Perera", email: "rider@orderly.test", role: "RIDER" },
  { name: "Amaya Fernando", email: "rider2@orderly.test", role: "RIDER" },
];

// Stops the script when the API says no
async function request(path, options) {
  const answer = await callApi(path, options);
  if (answer.status >= 400) {
    throw new Error(`${options?.method || "GET"} ${path} answered ${answer.status}: ${answer.data.error || "unknown error"}`);
  }
  return answer;
}

async function addMenu(token) {
  const { categories } = (await request("/categories?limit=100", { token })).data;
  const { menu_items: existing } = (await request("/menu?limit=100", { token })).data;

  for (const { dishes, image, ...details } of MENU) {
    let category = categories.find((item) => item.name === details.name);
    if (!category) {
      const body = { ...details, image: PHOTOS + image };
      category = (await request("/categories", { method: "POST", token, body })).data.category;
      console.log("Added category " + category.name);
    }
    for (const [name, price, description, photo] of dishes) {
      if (existing.some((dish) => dish.name === name)) continue;
      const body = { name, price, description, category: category._id };
      if (photo) body.image = PHOTOS + photo;
      await request("/menu", { method: "POST", token, body });
      console.log("  Added " + name);
    }
  }
}

async function addAccounts(token, password) {
  for (const { name, email, role } of ACCOUNTS) {
    const { users } = (await request("/users?search=" + encodeURIComponent(email), { token })).data;
    let user = users.find((item) => item.email === email);
    if (!user) {
      await request("/auth/signup", { method: "POST", body: { name, email, password } });
      const found = await request("/users?search=" + encodeURIComponent(email), { token });
      user = found.data.users.find((item) => item.email === email);
      console.log("Added account " + email);
    }
    if (user.role !== role) {
      await request(`/users/${user._id}/role`, { method: "PATCH", token, body: { role } });
    }
  }
}

async function main() {
  const password = process.env.DEMO_PASSWORD || "";
  if (validatePassword(password)) {
    throw new Error("Set DEMO_PASSWORD in web/.env first (8+ characters with upper, lower, number and symbol).");
  }

  console.log("Adding demo data through " + getApiUrl());
  const login = await request("/auth/login", {
    method: "POST",
    body: { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD },
  });
  const token = login.data.access_token;
  await addMenu(token);
  await addAccounts(token, password);
  await callApi("/auth/logout", { method: "POST", token, cookie: login.cookie });
  console.log("Done. The demo accounts use DEMO_PASSWORD from web/.env:");
  ACCOUNTS.forEach((account) => console.log(`  ${account.role.padEnd(13)} ${account.email}`));
}

main().catch(showError);
