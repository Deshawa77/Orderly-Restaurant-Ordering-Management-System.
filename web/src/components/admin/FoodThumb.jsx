// Small flat food drawings for dishes without a photo. `kind` comes from
// utils/foodKind.js; anything it doesn't know gets a covered plate.

function Biryani() {
  return (
    <>
      <ellipse cx="24" cy="31" rx="15" ry="7" fill="#7a4526" />
      <path d="M9 29c0-8 6.7-13 15-13s15 5 15 13z" fill="#f3e2bd" />
      <g fill="#f0a030">
        <circle cx="17" cy="24" r="1.4" />
        <circle cx="25" cy="21" r="1.4" />
        <circle cx="30" cy="25" r="1.4" />
        <circle cx="21" cy="27" r="1.2" />
      </g>
      <circle cx="27" cy="27" r="2.6" fill="#a8452a" />
      <path d="M20 18c2-3 5-3 6-2-2 1-3 2-6 2z" fill="#6aa84f" />
    </>
  );
}

function Burger() {
  return (
    <>
      <path d="M11 22c0-6 5.8-10 13-10s13 4 13 10z" fill="#e0943f" />
      <g fill="#f6e3b4">
        <ellipse cx="19" cy="16.5" rx="1" ry="0.6" />
        <ellipse cx="25" cy="15" rx="1" ry="0.6" />
        <ellipse cx="30" cy="17.5" rx="1" ry="0.6" />
      </g>
      <path d="M10 23.5c2 2 4-1 6 1s4-1 6 1 4-1 6 1 4-1 6 1 3-1 4 0v-2H10z" fill="#76b04f" />
      <path d="M12 25h24l-3 4H15z" fill="#f5c542" />
      <rect x="11" y="26" width="26" height="5" rx="2.5" fill="#6b3a22" />
      <path d="M11 32h26c0 3-2 5-5 5H16c-3 0-5-2-5-5z" fill="#d9883a" />
    </>
  );
}

function Pizza() {
  return (
    <>
      <circle cx="24" cy="24" r="15" fill="#d98a3d" />
      <circle cx="24" cy="24" r="12.5" fill="#f6cf62" />
      <g fill="#c2402f">
        <circle cx="19" cy="19" r="2.6" />
        <circle cx="29" cy="20" r="2.4" />
        <circle cx="22" cy="29" r="2.4" />
        <circle cx="30" cy="28" r="2.2" />
      </g>
      <path d="M25 24c1.5-2 3.5-2 4-1-1.5.5-2.5 1.5-4 1z" fill="#5d9a44" />
      <path d="M16 25c1-1.6 2.8-1.8 3.4-1-1.2.4-2.2 1.2-3.4 1z" fill="#5d9a44" />
    </>
  );
}

function Fries() {
  return (
    <>
      <g fill="#f5c542">
        <rect x="15" y="10" width="3.2" height="18" rx="1" transform="rotate(-8 16 19)" />
        <rect x="20" y="8" width="3.2" height="20" rx="1" />
        <rect x="25" y="9" width="3.2" height="19" rx="1" transform="rotate(6 26 18)" />
        <rect x="29.5" y="11" width="3.2" height="17" rx="1" transform="rotate(12 31 19)" />
        <rect x="17.5" y="12" width="3" height="16" rx="1" transform="rotate(4 19 20)" />
      </g>
      <path d="M13 22h22l-3 17H16z" fill="#c8402e" />
      <path d="M19 28c1.5 1.6 3 2.4 5 2.4s3.5-.8 5-2.4" stroke="#f6e3b4" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </>
  );
}

function Drink() {
  return (
    <>
      <path d="M27 6l-2 10" stroke="#e9e1d3" strokeWidth="2" strokeLinecap="round" />
      <path d="M15 14h18l-2.2 23a2 2 0 0 1-2 1.8H19.2a2 2 0 0 1-2-1.8z" fill="#e9e1d3" opacity="0.35" />
      <path d="M16 19h16l-1.6 18a2 2 0 0 1-2 1.8h-8.8a2 2 0 0 1-2-1.8z" fill="#8a5330" />
      <path d="M16 19h16l-.3 3H16.3z" fill="#f1dcc0" />
      <rect x="19" y="25" width="4" height="4" rx="1" fill="#d7ecf2" opacity="0.7" />
      <rect x="25" y="29" width="4" height="4" rx="1" fill="#d7ecf2" opacity="0.6" />
    </>
  );
}

function Dessert() {
  return (
    <>
      <ellipse cx="24" cy="35" rx="15" ry="4" fill="#e9e1d3" opacity="0.3" />
      <path d="M12 20h24v12a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3z" fill="#5a3020" />
      <path d="M12 20h24v3c-2 0-2 3-4 3s-2-3-4-3-2 4-4 4-2-4-4-4-2 3-4 3-2-3-4-3z" fill="#3d1f14" />
      <path d="M12 20c0-4 5-7 12-7s12 3 12 7z" fill="#6e3c26" />
      <circle cx="24" cy="12" r="3" fill="#d23b3b" />
      <path d="M24 9c1-2 3-3 4-3" stroke="#5d9a44" strokeWidth="1.4" fill="none" strokeLinecap="round" />
    </>
  );
}

function Curry() {
  return (
    <>
      <path d="M8 24h32c0 9-6.5 15-16 15S8 33 8 24z" fill="#8c4a2b" />
      <ellipse cx="24" cy="24" rx="16" ry="5.5" fill="#e8963a" />
      <circle cx="18" cy="23.5" r="2.6" fill="#b5532a" />
      <circle cx="28" cy="25" r="2.8" fill="#b5532a" />
      <path d="M22 21.5c2-2 4.5-2 5.5-1-2 .4-3.5 1.6-5.5 1z" fill="#6aa84f" />
      <path d="M18 15c-2-2 2-3 0-5.5M25 14c-2-2 2-3 0-5.5M32 15c-2-2 2-3 0-5.5" stroke="#e9e1d3" strokeOpacity="0.5" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </>
  );
}

function Fish() {
  return (
    <>
      <ellipse cx="24" cy="32" rx="16" ry="5" fill="#e9e1d3" opacity="0.35" />
      <path d="M9 24c5-8 17-10 24-2l6-5c-1 4-1 8 0 13l-6-5c-7 7-19 6-24-1z" fill="#d98a5a" />
      <path d="M17 19c2 3 2 7 0 10M22 18c2 4 2 8 0 12" stroke="#f3c79f" strokeWidth="1.4" fill="none" strokeLinecap="round" />
      <circle cx="13.5" cy="23" r="1.2" fill="#3d1f14" />
      <path d="M30 34a5 5 0 0 1 9-2z" fill="#f5d442" />
    </>
  );
}

function Salad() {
  return (
    <>
      <circle cx="17" cy="20" r="6" fill="#6aa84f" />
      <circle cx="26" cy="17" r="7" fill="#83bf5f" />
      <circle cx="33" cy="21" r="5" fill="#5d9a44" />
      <circle cx="21" cy="21" r="3.2" fill="#d2452f" />
      <circle cx="30" cy="20" r="2.6" fill="#f5c542" />
      <path d="M8 24h32c0 8.500-6.500 14-16 14S8 32.500 8 24z" fill="#c9a16b" />
    </>
  );
}

function Plate() {
  return (
    <>
      <ellipse cx="24" cy="33" rx="16" ry="4.5" fill="#e9e1d3" opacity="0.45" />
      <path d="M11 31a13 13 0 0 1 26 0z" fill="#c9a16b" />
      <circle cx="24" cy="16.5" r="2" fill="#c9a16b" />
    </>
  );
}

const DRAWINGS = {
  biryani: Biryani,
  burger: Burger,
  pizza: Pizza,
  fries: Fries,
  drink: Drink,
  dessert: Dessert,
  curry: Curry,
  fish: Fish,
  salad: Salad,
};

export default function FoodThumb({ kind, size = 48 }) {
  const Drawing = DRAWINGS[kind] || Plate;
  return (
    <svg className="food-thumb" width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <rect width="48" height="48" rx="12" fill="#2a1d15" />
      <Drawing />
    </svg>
  );
}
