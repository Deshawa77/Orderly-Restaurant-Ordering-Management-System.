// Picks the drawing for a dish without a photo from words in its name,
// or in its category when the name doesn't say enough
const KINDS = [
  ["burger", /burger|sandwich|bun\b|wrap|submarine/],
  ["pizza", /pizza/],
  ["fish", /fish|prawn|seafood|crab|tuna|calamari|cuttlefish|squid|lobster/],
  ["drink", /drink|juice|coffee|tea\b|soda|shake|smoothie|water|beer|cocktail|beverage|lassi|mojito/],
  ["dessert", /dessert|cake|ice cream|brownie|pudding|sweet|watalappan|pancake|waffle|donut/],
  ["fries", /fries|chips|side|starter|snack|bread|wings|roll/],
  ["salad", /salad|vegan|bowl|green/],
  ["curry", /curry|soup|stew|dhal|dal\b|noodle|pasta|ramen/],
  ["biryani", /rice|biryani|kottu|nasi|roti|hopper|string/],
];

export function getFoodKind(name = "", categoryName = "") {
  for (const text of [name.toLowerCase(), categoryName.toLowerCase()]) {
    const match = KINDS.find(([, words]) => words.test(text));
    if (match) return match[0];
  }
  return "plate";
}
