# Orderly – Web (React frontend)

The browser client for the Orderly restaurant ordering and management system.
It is built with **React + Vite** (JavaScript). The animated 3D background is
**three.js** through **React Three Fiber**. It talks to the Node/Express API in
`../api` through `/api/...`.

So far it has the **Sign up** and **Sign in** pages, plus a protected **Home**
page that shows the logged-in user.

## Running it

```bash
cd web
npm install
cp .env.example .env      # optional, only if the API isn't on localhost:8080
npm run dev               # http://localhost:5173
```

The API must be running (default `http://localhost:8080`). Vite forwards every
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
    ├── pages/              LoginPage, SignupPage, HomePage
    ├── components/
    │   ├── auth/           FormField, PasswordField, PasswordChecklist, AlertMessage, SubmitButton, Icons
    │   ├── layout/         AuthLayout (brand panel + "order ticket" card)
    │   ├── routing/        ProtectedRoute, GuestRoute
    │   └── three/          RestaurantScene (canvas), ContourBackground (shader), FloatingDishes, Dishes, shaders/
    ├── context/            AuthContext (user state, login / signup / logout)
    ├── services/           api.js (fetch wrapper), authService.js, ApiError.js
    ├── hooks/              useAuth, useAuthForm, usePointer, useReducedMotion, usePageTitle
    ├── utils/              validation, errorMessages, jwt, storage, webgl
    ├── styles/             global.css (tokens), auth.css, home.css
    └── assets/             logo
```

## How it matches the API

| Frontend | API (`api/src/modules/auth`) |
|---|---|
| `signupUser()` → `POST /api/auth/signup` `{ name, email, password }` | `signup` controller, `signup_schema` |
| `loginUser()` → `POST /api/auth/login` `{ email, password }` | `login` controller, `login_schema` |
| `utils/validation.js` | Same rules as the zod schemas: name at least 3 characters (trimmed), zod's email pattern, and a password of 8+ characters with upper, lower, number and special characters |
| Error banner | Reads `{ error }` from `errorHandler.ts` and maps the status code to a friendly message |
| Session | `access_token`, `refresh_token` and `user` are saved in `localStorage`. An expired access token (1 hour) signs the user out, because the API has no refresh endpoint yet |

`confirmPassword` is only checked in the browser and is never sent.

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
`nginx.conf` sends `/api/` to a service called `api` on port 8080, so the
root `compose.yaml` should name the backend service `api`.
