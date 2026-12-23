# Deployment Guide

Maktabati monorepo: `front/` (Angular 22) + `back/` (Node/Express/Mongoose).

## Prerequisites
- MongoDB Atlas cluster
- Render account (backend)
- Vercel account (frontend)
- Node.js >= 26 (engines: `^22.22.3 || ^24.15.0 || >=26.0.0`)

---

## 1. MongoDB Atlas

1. Create a cluster (free shared tier is fine).
2. Create a **dedicated database user** (Database Access → Add New Database User) with read/write on the `maktabati` database. Do **not** reuse the Atlas owner account.
3. Network Access: add the Render outbound IP (or `0.0.0.0/0` for simplest setup, not recommended for production).
4. Get the connection string: `mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/maktabati`.
5. The **database name** is `maktabati` (test database: `maktabati_test`).
6. `MONGO_URI` goes in the **Backend on Render** environment variables (see below). Never commit it.

---

## 2. Backend on Render

- **Runtime:** Node
- **Root Directory:** `back`
- **Build command:** `npm install`
- **Start command:** `npm start`
- **Node version:** 26 (matches `engines` in `back/package.json`)

### Environment variables (Render dashboard → Environment)

| Name | What to put | Secret? |
|------|-------------|---------|
| PORT | Render assigns the port; leave unset or set to `10000` | No |
| MONGO_URI | Atlas connection string incl. credentials & database `maktabati` | **Yes** |
| MONGO_URI_TEST | Atlas connection string for the test database `maktabati_test` | **Yes** |
| ENVIRONMENT | `production` | No |
| JWT_SECRET | A long random string (generate one, never reuse) | **Yes** |
| JWT_EXPIRES_IN | `7d` | No |
| SALT_ROUNDS | `10` | No |
| CLIENT_URL | The Vercel frontend URL, **exact match, no trailing slash**, comma-separated list if multiple (e.g. `https://app.vercel.app,https://custom.domain`) | No |
| FRONTEND_URL | The frontend base URL used in the password-reset email link (no `/api/v1`). Defaults to the first `CLIENT_URL` entry if unset | No |
| MAIL_HOST | SMTP host for password-reset emails (default `smtp.gmail.com`). Leave empty to skip real email (reset link is logged in the server console instead) | No |
| USER_EMAIL | Gmail account used to send reset emails (also the From address) | **Yes** |
| USER_PASS | Gmail app password | **Yes** |
| CLOUDINARY_CLOUD_NAME | Cloudinary cloud name | **Yes** |
| CLOUDINARY_API_KEY | Cloudinary API key | **Yes** |
| CLOUDINARY_API_SECRET | Cloudinary API secret | **Yes** |

### Notes
- The free Render tier **sleeps after inactivity**; the first request after sleep can take about **a minute** to wake up.
- Health-check path: `GET /health` (no auth required, returns `{ success: true, status: "ok" }`, no secrets). Use this for Render health checks.
- The server listens on `process.env.PORT` bound to `0.0.0.0`.
- CORS origin is read from `CLIENT_URL` and accepts a comma-separated list with exact match (no trailing slash).
- Helmet is on; rate limiting is enabled on `/auth` routes and generally on `/api/v1`.
- Password reset: `POST /api/v1/auth/forgot-password` with `{ "email" }` emails a reset link (requires `USER_EMAIL`/`USER_PASS` and `MAIL_HOST`); `POST /api/v1/auth/reset-password/:token` with `{ "password" }` sets the new password. The token expires after 10 minutes and is single-use.
- Email verification: signup creates an unverified account and emails a 6-digit code (10 minutes, single-use); login is blocked until it is confirmed. The confirm page can resend the code via `POST /api/v1/auth/resend-verification`.

---

## 3. Frontend on Vercel

- **Framework preset:** Angular
- **Root Directory:** `front`
- **Install command:** `npm install`
- **Build command:** `npm run build:vercel` (runs `front/scripts/set-env.js` then `ng build`)
- **Output directory:** `dist/maktabati-front/browser`
- **Node version:** 26 (matches `engines` in `front/package.json`)

### Environment variable (Vercel dashboard → Settings → Environment Variables)

| Name | What to put | Secret? |
|------|-------------|---------|
| API_URL | The **backend URL including `/api/v1`** (e.g. `https://maktabati.onrender.com/api/v1`) | No |

Angular compiles environment files into the bundle, so Vercel variables do **not** reach them automatically. `front/scripts/set-env.js` runs at build time and writes the production `apiUrl` from `API_URL`. It fails the build with a clear message if `API_URL` is missing on Vercel.

### Important link
Once the frontend URL is known, set **`CLIENT_URL` on the backend (Render)** to that Vercel URL (exact match, no trailing slash) and **redeploy the backend**, otherwise CORS will reject frontend requests.

---

## 4. Order of deployment

1. Create the MongoDB Atlas cluster + dedicated database user + get `MONGO_URI`.
2. Deploy the **backend on Render** (`back`, `npm install`, `npm start`) with all env vars except `CLIENT_URL` (can use a placeholder first).
3. Deploy the **frontend on Vercel** (`front`, `npm install`, `npm run build:vercel`) with `API_URL` = backend URL including `/api/v1`.
4. Get the frontend URL from Vercel; set **`CLIENT_URL`** on the backend (Render) to that URL and redeploy the backend.
5. Run the smoke-test checklist below.

---

## 5. Smoke-test checklist

- [ ] Sign up with a demo email (not a real inbox), enter the 6-digit code from the email, and land logged in
- [ ] Resend the confirmation code from the confirm page if needed
- [ ] Login with that demo user
- [ ] Browse the catalog (books list)
- [ ] Open a book and use the reader (page-turn sound, read-aloud, themes)
- [ ] Switch language (Arabic ↔ English)
- [ ] Access the admin area (books, categories, authors, users)
- [ ] Cover upload (Cloudinary)
- [ ] Request a password reset email, open the link, and set a new password
- [ ] Delete a book and confirm the confirmation dialog appears and the delete runs
- [ ] Delete a category/author that is in use and confirm the "in use" message appears

---

## 6. Creating a demo user and an admin

1. Sign up a normal user through the frontend with a **demo email** (not a real one).
2. Promote that user to admin without using real emails:

```bash
cd back
npm install
# set MONGO_URI in .env (pointing at your Atlas database)
node scripts/makeAdmin.js <demo-email>         # dry-run: inspects the user
node scripts/makeAdmin.js <demo-email> --apply # sets role = admin
```

`makeAdmin.js` connects via `MONGO_URI`, finds the user by email, and (with `--apply`) sets `role = "admin"`. It is a dry-run unless `--apply` is passed.
