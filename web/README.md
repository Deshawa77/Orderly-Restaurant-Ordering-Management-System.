# Orderly – Web (React frontend)

The browser client for the Orderly restaurant ordering and management system.
It is built with **React + Vite** (JavaScript). The animated 3D background is
**three.js** through **React Three Fiber**. It talks to the Node/Express API in
`../api` through `/api/...`.

| Who | Pages |
|---|---|
| Everyone | Sign in, Sign up, Forgot / Reset password, Profile, Notifications |
| Customer | Home, Menu, Basket, Checkout (with a map pin), My orders, Order page with live tracking |
| Rider | Deliveries: take one, follow the route, share the location, finish it |
| Kitchen and staff | Kitchen board, Deliveries (live map), Menu. Only the kitchen can move orders along |
| Admin | Dashboard, Orders, Deliveries, Menu, Categories, Users, Analytics, Settings |

## Running it

```bash
cd web
npm install
cp .env.example .env      # ports, API address and map settings
npm run dev               # http://localhost:5173
```

The API must be running on `http://localhost:8080` (`PORT` in `api/.env`). Vite forwards every
`/api` request to it (also the live delivery updates, which use a WebSocket), so the browser only ever talks to one origin. The API has
no CORS headers, so this proxy is what makes the requests work.

| Script | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm test` | Unit tests (Mocha, TDD interface, Chai `assert`) |
| `npm run lint` | ESLint static analysis |
| `npm run seed-demo` | Add a demo menu and one demo account per role (see below) |
| `npm run create-admin` | Create or check the admin account from `ADMIN_*` in `.env` (see below) |

## Folder structure

```
web/
├── index.html
├── vite.config.js          dev server + /api proxy
├── eslint.config.js
├── Dockerfile, nginx.conf  container build: React build served by Nginx, /api proxied
├── public/                 favicon
├── scripts/                create-admin.js, seed-demo.js (Node scripts, read web/.env)
├── test/                   Mocha unit tests for utils
└── src/
    ├── main.jsx            entry point (router + auth provider)
    ├── App.jsx             routes + the 3D scene
    ├── pages/              one file per page (Admin... = dashboard pages)
    ├── components/
    │   ├── auth/           FormField, PasswordField, PasswordChecklist, AlertMessage, SubmitButton, Icons
    │   ├── account/        Avatar, RoleBadge, StatusBadge
    │   ├── admin/          AdminHeader, StatCard, SalesChart (SVG), PopularItems, ConfirmDialog,
    │   │                   OrderStatusBadge, FoodThumb, AdminIcons
    │   ├── layout/         AuthLayout (signed-out frame), AppLayout (signed-in top bar), AdminLayout (admin sidebar)
    │   ├── shop/           DishCard, DishPhoto, QuantityStepper, OrderCard, OrderProgress, OrderSummary
    │   ├── map/            BaseMap, DeliveryMap (route + moving rider), LocationPicker, markers (Leaflet)
    │   ├── delivery/       DispatchBoard (staff and admin)
    │   ├── common/         EmptyState, Pager, NotificationBell
    │   ├── routing/        ProtectedRoute, GuestRoute
    │   └── three/          RestaurantScene (canvas), ContourBackground (shader), FloatingDishes, Dishes, shaders/
    ├── context/            Auth (user, login, logout), Cart (basket), Toast (short messages)
    ├── services/           api.js (fetch + token refresh), one file per API module, deliverySocket.js (Socket.io)
    ├── config.js           settings from .env: API path, restaurant location, map tiles
    ├── hooks/              useResource (load + refresh data), useCart, useRide, useDeliveryEvents, useAuthForm...
    ├── utils/              rules and formatting without React: orders, delivery, geo, analytics, validation...
    ├── styles/             global.css (tokens), auth.css, app.css, shop.css, map.css, admin.css (dashboard)
    └── assets/             logo, venue-dining.webp (promo card photo, 760px wide)
```

## How it matches the API

| Page / feature | API endpoint |
|---|---|
| Sign up | `POST /api/auth/signup` `{ name, email, password }` |
| Sign in | `POST /api/auth/login` `{ email, password }`, then `GET /api/users/me` for the role |
| Stay signed in | Access token (1 hour) in `localStorage`; refresh token is the API's **httpOnly cookie**. On a 401 "access token" error `services/api.js` calls `POST /api/auth/refresh` and retries once |
| Sign out | `POST /api/auth/logout` (revokes the session, clears the cookie) |
| Forgot password | `POST /api/auth/forgot-password` `{ email }` |
| Reset password | `/reset-password?token=...` (the link in the email) → `POST /api/auth/reset-password` `{ token, new_password }` |
| Profile | `GET` / `PATCH /api/users/me` `{ name?, profile_picture? }` |
| Change password | `POST /api/auth/change-password` `{ current_password, new_password }` → API ends every session, so the user signs in again |
| Home, Menu | `GET /api/categories?is_active=true`, `GET /api/menu?name&category&page&limit&sort_by&sort_order` |
| Basket | `GET` / `DELETE /api/cart`, `POST /api/cart/items`, `PATCH` / `DELETE /api/cart/items/:id` |
| Checkout | `POST /api/orders`, then `POST /api/delivery` with the map pin |
| My orders, Order page | `GET /api/orders`, `GET /api/orders/:id`, `PATCH /api/orders/:id/cancel`, `GET /api/delivery/order/:id` |
| Kitchen board, Admin orders | `GET /api/orders?status&start_date&end_date&search`, `PATCH /api/orders/:id/status` |
| Rider page | `/api/delivery`: available, mine, accept, location, status |
| Deliveries (staff, admin) | `GET /api/delivery`, free riders, assign |
| Live updates | Socket.io on `/api/socket.io`: `delivery:updated`, `delivery:location`, `delivery:removed` |
| Dashboard, Analytics | Added up in `utils/analytics.js` from `GET /api/orders` (the latest 1,000 of the last year) |
| Admin menu | `GET` / `POST /api/menu`, `PATCH` / `DELETE /api/menu/:id` |
| Notifications | `GET /api/notification`, mark one as read |
| Manage users `/admin/users` (`USER_MANAGE`) | `GET /api/users?search&role&page&limit&sort_by&sort_order`, `PATCH /api/users/:id/role`, `PATCH /api/users/:id/status` `{ is_active }`, `DELETE /api/users/:id` |
| User details `/admin/users/:id` | `GET /api/users/:id` (`{ user: null }` means not found) |
| Menu categories `/admin/categories` (`CATEGORY_MANAGE`) | `GET` / `POST /api/categories`, `PATCH` / `DELETE /api/categories/:id` (a category with dishes is hidden, not deleted) |
| Google sign in | `GET /api/auth/google` - hidden until `VITE_GOOGLE_AUTH_ENABLED=true` (the callback currently returns JSON instead of redirecting back) |

Orders have no live event in the API, so the order page and the kitchen board ask again every 8 seconds
(not while the tab is in the background). The rider's position arrives straight away over Socket.io.

`utils/validation.js` copies the zod schemas (name 3-100, email up to 254, password
8-128 with upper, lower, number and a non-space special character; profile name 1-50).
`utils/permissions.js` copies `rolePermissions.ts` to decide which links to show;
the API still checks every request.

## Admin dashboard

`/admin` uses a sidebar layout with a dining-room theme: sandstone arch, copper tubes, warm lights and a dark
marble floor, drawn in CSS/SVG. The "Good Food. Happy Customers." card uses a photo of the dining room under
a dark gradient so the text stays readable.

The API has no way to delete an order, so orders are cancelled instead (only before cooking starts).
It also only lets customers place orders, so there is no "new order" form for admins.

## Maps and live tracking

- The maps are **OpenStreetMap** tiles shown with **Leaflet**. There is no API key and no cost. The credit line
  on the map is required. `map.css` turns the normal light tiles into a dark map with a CSS filter.
- The road route comes from the API (OSRM), as an encoded polyline that `utils/geo.js` decodes.
- `VITE_RESTAURANT_*` must be the same place as `RESTAURANT_*` in `api/.env`.
- Browsers only share a location on `https://` or `localhost`, so a phone on `http://192.168...` can't use
  "Share location".
- `VITE_DEMO_RIDE_ENABLED=true` adds a **Demo ride** button that drives along the route by itself.

## Demo data

1. Run `npm run create-admin` (see below) and set `DEMO_PASSWORD` in `web/.env`.
2. Run `npm run seed-demo`. It adds 5 categories, 14 dishes and the accounts `customer@`, `kitchen@`,
   `rider@` and `rider2@orderly.test`. Running it again only adds what is missing.

It writes to whichever database the API is connected to, so check `MONGODB_URI` first.

To try a delivery, sign in as two people at once: use a normal window and a private window.

Photos (Wikimedia Commons, loaded from there, resized):

| Photo | Author | Licence |
|---|---|---|
| Chicken Kottu | Dan arndt | CC BY-SA 4.0 |
| Lamprais (Sri Lankan cuisine) | AntanO | CC BY-SA 4.0 |
| Egg hoppers sri Lanka | Z thomas | CC BY-SA 3.0 |
| Idiyappam and curry in Green leaf plate | Charles Haynes | CC BY-SA 2.0 |
| Sambal Spicy Seafood Fried Rice - Ho Chiak | Andy Li | CC0 |
| Fried Calamari Rings | Maksym Kozlenko | CC BY-SA 4.0 |
| Cheeseburger with fries - Massachusetts | Daderot | CC0 |
| Eataly Las Vegas - Feb 2019 - 12 | Sarah Stierch (Missvain) | CC BY 4.0 |
| Beef Samosas | Jen Arrr | CC BY-SA 2.0 |
| [Chocolate brownies without table](https://commons.wikimedia.org/wiki/File:Chocolate_brownies_without_table.jpg) | see the file page | CC BY-SA 3.0 |
| A cold coffee of Salem | Thamizhpparithi Maari | CC BY-SA 4.0 |
| Glasses of Mango juice | Kvr.lohith | CC BY-SA 4.0 |

## Admin account

The API gives every new account the `CUSTOMER` role and has no endpoint that can create the
first admin. To set one up for local development:

1. Fill in `ADMIN_NAME`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `web/.env` (placeholders are in
   `.env.example`). `web/.env` is gitignored. These names have **no `VITE_` prefix**, so Vite never
   puts them in the browser bundle, and the React code never reads them.
2. With the API running, run `npm run create-admin`. It signs up the account (or signs in if it
   exists) and checks the role.
3. The first time, it prints one `mongosh` command that sets the role to `ADMIN`. Run it, then run
   `npm run create-admin` again. After that, admins can change anyone's role from **Admin → Users**.

After signing in, admins land on `/admin`, the kitchen and staff on `/kitchen`, riders on `/rider` and customers on
`/home`. Opening a page of another role sends you back to your own.
You can't change your own role or status, so an admin can't lock themselves out.

## 3D / animation notes

- One WebGL canvas stays fixed behind the page. It is mounted once, so moving between
  Sign in, Sign up and Home turns the ring of dishes instead of reloading the scene.
- The background is a topographic contour shader that bends around the cursor.
  The dishes are low-poly models made from basic three.js shapes, so there are no
  model files to download.
- The 3D scene is lazy-loaded (`React.lazy`), so the forms appear right away.
- With no WebGL2 there is a CSS gradient instead. When `prefers-reduced-motion` is
  on, the scene stops animating and the CSS animations are turned off.
- The pixel ratio is capped (1.25 on desktop, 2 on mobile).
- The 3D scene is only loaded on the sign-in pages, Home and Profile. The admin pages have no WebGL. Their depth comes from CSS 3D transforms:
  - Cards marked `data-tilt` (stat cards, quick actions, the promo card) lean towards the mouse with
    a soft glare. `useTilt` uses one `pointermove` listener for the whole page and updates once per
    animation frame.
  - The promo photo slowly zooms and moves against the tilt, and the background arch drifts with the mouse.
  - Cards rise in one after another, the stat numbers count up (`useCountUp`) and the sales line draws
    itself when the range changes.
  - Tilt and parallax are off on touch screens; with `prefers-reduced-motion` all of it is off.

## Docker

`Dockerfile` builds the app with Node and serves `dist/` with Nginx on port 80.
`nginx.conf` sends `/api/` to a service called `api` on port 8080, so the
root `compose.yaml` should name the backend service `api`.
