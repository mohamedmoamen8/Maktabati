# Maktabati

Bilingual (Arabic / English) online book reading application: catalog, reader with page-turn sound and read-aloud, bookmarks, monthly reader report with closest-author match, recommendations, personal library, and an admin area.

## Pitch

Maktabati lets readers discover books, read them in a themed reader (white / sepia / dark), track progress automatically, and get a monthly reading report matched to the author closest to their taste. Admins manage books, categories, authors, and users through a dedicated admin area.

## Badges

[![Angular 22](https://img.shields.io/badge/Angular-22-DD0031?logo=angular&logoColor=white)]()
[![Node.js / Express 5](https://img.shields.io/badge/Node.js-Express%205-339933?logo=nodedotjs&logoColor=white)]()
[![MongoDB / Mongoose](https://img.shields.io/badge/MongoDB-Mongoose-4EA94B?logo=mongodb&logoColor=white)]()
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)]()

## Live demo & video

- Live demo: TODO
- Walkthrough video: TODO

## Features

- Bilingual UI (Arabic default / English) with RTL layout support
- Reader with page-turn sound and read-aloud ("Read to me")
- Bookmarks, saved automatically
- Monthly reader report with closest-author match
- Recommendations based on reading taste
- Personal library (my library)
- Admin area: books, categories, authors, users

## Screenshots

TODO: place screenshots under `docs/screenshots/`

## Tech stack

| Layer | Technology |
|-------|------------|
| Frontend | Angular 22 (standalone components, signals), RxJS, Bootstrap 5, @ngx-translate |
| Backend | Node.js, Express 5, Mongoose |
| Database | MongoDB (MongoDB Atlas) |
| Auth | JWT + bcryptjs |
| File upload | Multer + Cloudinary |
| Email | Nodemailer |
| Validation | Yup |
| i18n | @ngx-translate |

## Architecture

```mermaid
graph TD
  Browser[Browser / Mobile] -->|HTTP| Vercel[Vercel - Angular SPA]
  Vercel -->|API calls| Render[Render - Node/Express API]
  Render -->|Mongoose| Atlas[MongoDB Atlas]
  Render -->|Uploads| Cloudinary[Cloudinary]
  Render -->|Email| SMTP[(SMTP / Nodemailer)]
```

## ER diagram (collections in `back/features`)

```mermaid
erDiagram
  User ||--o{ ReadingHistory : has
  User ||--o{ ReadingProgress : tracks
  User ||--o{ MonthlyReport : owns
  Book ||--o{ Page : contains
  Book ||--o{ ReadingHistory : appears in
  Book ||--o{ ReadingProgress : tracked in
  Book }o--|| Author : written by
  Book }o--o{ Category : categorized
  MonthlyReport }o--|| Author : matched author
  MonthlyReport }o--o{ Book : recommendations
  MonthlyReport }o--o{ Category : top categories
```

## Setup

### Backend (`back/`)

```bash
cd back
npm install
cp .env.example .env   # fill in the values (names only in .env.example)
npm start
```

### Frontend (`front/`)

```bash
cd front
npm install
npm start          # dev: ng serve on http://localhost:4200
npm run build      # production build (ng build)
npm run build:vercel # production build for Vercel
```

## Environment variables (names only)

Backend (`back/.env`):
- PORT, MONGO_URI, MONGO_URI_TEST, ENVIRONMENT, JWT_SECRET, JWT_EXPIRES_IN, SALT_ROUNDS, CLIENT_URL, CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET

Frontend (`front/`):
- API_URL (injected at build time via `front/scripts/set-env.js`)

## Scripts

`back/`:
- `npm start` — run the API (`node server.js`)
- `npm run dev` — nodemon (dev only)
- `npm run import:books` — import books

`front/`:
- `npm start` — `ng serve`
- `npm run build` — `ng build` (production)
- `npm run build:vercel` — run `front/scripts/set-env.js` then `ng build` (Vercel)
- `npm test` — `ng test`

## Project structure

```
front/            Angular 22 SPA
  src/app/pages/          routed pages (auth/login, auth/signup, home, books, book-details,
                          reader, report, my-library, error, admin/*)
  src/app/components/     reusable UI (navbar, book-card, book-cover, language-switcher, ...)
  src/app/services/       API services
  src/app/guard/          route guards
  src/app/interceptor/    auth & error interceptors
  src/app/layouts/        main & admin layouts
  src/app/models/         API response interfaces
back/             Node / Express / Mongoose API
  server.js              entry: connectDB() then app.listen(PORT)
  app.js                 middleware, routers under /api/v1, 404, global error
  config/                connectDB, cloudinary
  middleware/            validator, globalError, auth (protect + restrictTo)
  validations/           Yup schemas per feature
  utils/                 AppError, ApiFeatures, sendEmail, filterFields
  features/<name>/       model, service, controller, routes (+ validations)
  scripts/               maintenance & admin scripts
```

## Deployment summary

Step-by-step guide: `docs/DEPLOYMENT.md` (MongoDB Atlas, backend on Render, frontend on Vercel).

## What I learned

- Environment variables must never be committed; Angular compiles env into the bundle, so Vercel variables need a build-time script.
- CORS must match the frontend origin exactly (no trailing slash) and accepts a comma-separated list.
- Helmet, rate limiting on `/auth` and the API, and an unauthenticated `GET /health` endpoint for platform health checks.

## Roadmap

- Offline reading / download
- More reader themes
- Reading challenges & streaks
- Social sharing
