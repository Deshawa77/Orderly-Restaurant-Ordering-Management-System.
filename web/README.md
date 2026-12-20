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

## Folder structure

```
web/
├── index.html
├── vite.config.js          dev server + /api proxy
├── eslint.config.js
├── Dockerfile, nginx.conf  container build: React build served by Nginx, /api proxied
├── public/                 favicon
├── test/                   Mocha unit tests for utils
└── src/
    ├── main.jsx            entry point (router + auth provider)
    ├── App.jsx             routes + the 3D scene
    ├── pages/              Login, Signup, ForgotPassword, ResetPassword, Home, Profile, AdminUsers
    ├── components/
    │   ├── auth/           FormField, PasswordField, PasswordChecklist, AlertMessage, SubmitButton, Icons
    │   ├── account/        Avatar, RoleBadge
    │   ├── layout/         AuthLayout (signed-out frame), AppLayout (signed-in top bar)
    │   ├── routing/        ProtectedRoute, GuestRoute
    │   └── three/          RestaurantScene (canvas), ContourBackground (shader), FloatingDishes, Dishes, shaders/
    ├── context/            AuthContext (user state, login / signup / logout)
    ├── services/           api.js (fetch + token refresh), authService.js, userService.js, ApiError.js
    ├── hooks/              useAuth, useAuthForm, usePointer, useReducedMotion, usePageTitle
    ├── utils/              validation, permissions, errorMessages, jwt, storage, format, webgl
    ├── styles/             global.css (tokens), auth.css, app.css
    └── assets/             logo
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
| Manage users (ADMIN, `USER_MANAGE`) | `GET /api/users?search&role&page&limit&sort_by&sort_order`, `PATCH /api/users/:id/role`, `DELETE /api/users/:id` |
| Google sign in | `GET /api/auth/google` - hidden until `VITE_GOOGLE_AUTH_ENABLED=true` (the callback currently returns JSON instead of redirecting back) |

`utils/validation.js` copies the zod schemas (name 3-100, email up to 254, password
8-128 with upper, lower, number and a non-space special character; profile name 1-50).
`utils/permissions.js` copies `rolePermissions.ts` to decide which links to show;
the API still checks every request.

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

## Docker

`Dockerfile` builds the app with Node and serves `dist/` with Nginx on port 80.
`nginx.conf` sends `/api/` to a service called `api` on port 5050, so the
root `compose.yaml` should name the backend service `api`.
