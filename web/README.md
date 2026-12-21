# Orderly – Web (React frontend)

The browser client for the Orderly restaurant ordering and management system.
It is built with **React + Vite** (JavaScript). The animated 3D background is
**three.js** through **React Three Fiber**. It talks to the Node/Express API in
`../api` through `/api/...`.

Pages so far: **Sign in**, **Sign up**, **Forgot password**, **Reset password**,
and, once signed in, **Home**, **Profile** (edit details, change password) and
**Manage users** (admin only).

## Running it

```bash
cd web
npm install
cp .env.example .env      # ports and API address (all local ports are 5000-5999)
npm run dev               # http://localhost:5173
```

The API must be running on `http://localhost:5050` (set `PORT=5050` in `api/.env`). Vite forwards every
`/api` request to it, so the browser only ever talks to one origin. The API has
no CORS headers, so this proxy is what makes the requests work.

| Script | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm test` | Unit tests (Mocha, TDD interface, Chai `assert`) |
| `npm run lint` | ESLint static analysis |
| `npm run create-admin` | Create or check the admin account from `ADMIN_*` in `.env` (see below) |

## Folder structure

```
web/
├── index.html
├── vite.config.js          dev server + /api proxy
├── eslint.config.js
├── Dockerfile, nginx.conf  container build: React build served by Nginx, /api proxied
├── public/                 favicon
├── scripts/                create-admin.js (Node script, reads web/.env)
├── test/                   Mocha unit tests for utils
└── src/
    ├── main.jsx            entry point (router + auth provider)
    ├── App.jsx             routes + the 3D scene
    ├── pages/              Login, Signup, ForgotPassword, ResetPassword, Home, Profile,
    │                       AdminDashboard, AdminOrders, AdminMenu, AdminCategories,
    │                       AdminUsers, AdminUserDetail, AdminAnalytics, AdminSettings
    ├── components/
    │   ├── auth/           FormField, PasswordField, PasswordChecklist, AlertMessage, SubmitButton, Icons
    │   ├── account/        Avatar, RoleBadge, StatusBadge
    │   ├── admin/          AdminHeader, StatCard, SalesChart (SVG), PopularItems, ConfirmDialog,
    │   │                   OrderStatusBadge, FoodThumb, AdminIcons
    │   ├── layout/         AuthLayout (signed-out frame), AppLayout (signed-in top bar), AdminLayout (admin sidebar)
    │   ├── routing/        ProtectedRoute, GuestRoute
    │   └── three/          RestaurantScene (canvas), ContourBackground (shader), FloatingDishes, Dishes, shaders/
    ├── context/            AuthContext (user state, login / signup / logout)
    ├── services/           api.js (fetch + token refresh), authService.js, userService.js, categoryService.js,
    │                       orderService.js, menuService.js, ApiError.js
    ├── data/               sampleData.js + sampleStore.js (sample orders / menu / sales until the API has them)
    ├── config.js           USE_SAMPLE_DATA switch
    ├── hooks/              useAuth, useAuthForm, useConfirmDelete, useCountUp, useTilt, usePointer,
    │                       useReducedMotion, usePageTitle
    ├── utils/              validation, permissions, adminFeatures, account, orders, chart, query, errorMessages,
    │                       jwt, storage, format, motion, webgl
    ├── styles/             global.css (tokens), auth.css, app.css, admin.css (dashboard)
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
| Admin dashboard `/admin` (ADMIN) | `GET /api/users?role=X&limit=1` per role for the totals, `GET /api/users?sort_by=createdAt&sort_order=desc&limit=5` for the newest accounts |
| Manage users `/admin/users` (`USER_MANAGE`) | `GET /api/users?search&role&page&limit&sort_by&sort_order`, `PATCH /api/users/:id/role`, `PATCH /api/users/:id/status` `{ is_active }`*, `DELETE /api/users/:id` |
| User details `/admin/users/:id` | `GET /api/users/:id` (`{ user: null }` means not found) |
| Menu categories `/admin/categories` (`CATEGORY_MANAGE`) | `GET /api/categories?name&is_active&page&limit&sort_by&sort_order`*, `POST /api/categories` `{ name, description?, image? }`* |
| Google sign in | `GET /api/auth/google` - hidden until `VITE_GOOGLE_AUTH_ENABLED=true` (the callback currently returns JSON instead of redirecting back) |

\* Only on the `backend/api` branch so far. On `main` these answer 404 and the page says the newer API is needed.

`utils/validation.js` copies the zod schemas (name 3-100, email up to 254, password
8-128 with upper, lower, number and a non-space special character; profile name 1-50).
`utils/permissions.js` copies `rolePermissions.ts` to decide which links to show;
the API still checks every request.

## Admin dashboard

`/admin` uses a sidebar layout (Dashboard, Orders, Menu, Categories, Customers, Analytics, Settings) with a
dining-room theme: sandstone arch, copper tubes, warm lights and a dark marble floor, drawn in CSS/SVG.
The "Good Food. Happy Customers." card uses a photo of the dining room under a dark gradient so the text
stays readable. The 3D scene is only loaded on the customer pages.

| Part | Data |
|---|---|
| Total Customers, Customers page, user details, categories | Real API (`/api/users`, `/api/categories`) |
| Total Orders, Revenue, Active Orders, Sales Overview, Recent Orders, Popular Menu Items, Orders page, Menu page, Analytics | **Sample data** for now (`src/data/`): the API has no orders or menu-items module yet |

Every list has a **Delete** action. It asks first in a confirmation dialog (`ConfirmDialog`, Escape cancels),
then calls the service.

- **Real API:** `DELETE /api/users/:id` already works.
- **Not in the API yet:** `DELETE /api/categories/:id`. The dialog says so until the route exists.
- **Sample data:** deleting orders and menu items changes the sample data until the page reloads.

When the backend adds the orders and menu endpoints, set `VITE_USE_SAMPLE_DATA=false` in `web/.env` and
restart `npm run dev`. `services/orderService.js` and `services/menuService.js` already contain the real
calls they will make (`GET/POST /api/orders`, `PATCH /api/orders/:id/status`, `DELETE /api/orders/:id`,
`GET /api/orders/summary`, `GET /api/orders/sales?range=`, `GET/POST /api/menu-items`,
`GET /api/menu-items/popular`, `PATCH` / `DELETE /api/menu-items/:id`). The sample store answers in the same
shapes, so the pages don't change. If the backend picks different paths, only those two service files need editing.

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

Admins land on `/admin` after signing in. Everyone else lands on `/home`, and `/admin/*` sends them back there.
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
- The admin pages have no WebGL. Their depth comes from CSS 3D transforms:
  - Cards marked `data-tilt` (stat cards, quick actions, the promo card) lean towards the mouse with
    a soft glare. `useTilt` uses one `pointermove` listener for the whole page and updates once per
    animation frame.
  - The promo photo slowly zooms and moves against the tilt, and the background arch drifts with the mouse.
  - Cards rise in one after another, the stat numbers count up (`useCountUp`) and the sales line draws
    itself when the range changes.
  - Tilt and parallax are off on touch screens; with `prefers-reduced-motion` all of it is off.

## Docker

`Dockerfile` builds the app with Node and serves `dist/` with Nginx on port 80.
`nginx.conf` sends `/api/` to a service called `api` on port 5050, so the
root `compose.yaml` should name the backend service `api`.
