# Maktabati

Bilingual (Arabic / English) online book reading app. Readers browse a catalogue, read books in a themed reader with progress tracking and bookmarks, and get a monthly reading report with the author closest to their taste. Admins manage books, categories, authors and users from a separate admin area.

Built on the MEAN stack (MongoDB, Express, Angular, Node.js) as my NTI final project.

**Live demo:** https://maktabati20.vercel.app/

Reading a book needs an account: sign up on the demo and confirm the code sent to your email.

## Screenshots

### Home

![Home page in English](docs/screenshots/01-home-en.png)

### Catalogue

![Catalogue with search, category filters and sorting](docs/screenshots/02-catalog-en.png)

### Book page

![Book details page](docs/screenshots/03-book-details-en.png)

### Reader

![Reader with theme switch, font size, page turn and read aloud](docs/screenshots/08-reader.png)

### My Library

![My Library with a book in progress](docs/screenshots/09-my-library.png)

### Sign in and sign up

![Login page](docs/screenshots/04-login.png)

![Sign up page](docs/screenshots/05-signup.png)

### Arabic interface (RTL)

![Home page in Arabic](docs/screenshots/06-home-ar.png)

### Phone width

<img src="docs/screenshots/07-home-mobile.png" width="390" alt="Home page at phone width">

## Features

- **Catalogue**: 47 books imported from Project Gutenberg, with a search box, category chips, sort by newest / most read / most viewed, and load more.
- **Book pages**: cover, author, category, description, language, page count, reads and views.
- **Bilingual UI**: Arabic by default with RTL layout, English toggle on the same routes, choice remembered in the browser.
- **Accounts**: signup with an email verification code, JWT login, forgot password and reset by emailed token.
- **Reader**: white / sepia / dark themes, page-turn sound, read-aloud through the browser speech API, bookmarks, saved reading progress and a finished state.
- **My Library**: books in progress and books finished.
- **Monthly report**: pages read, minutes, books started and finished, top categories, the author closest to your reading taste, and recommendations. The current month reports as in progress until it closes.
- **Admin area**: dashboard stats, books (with Cloudinary image upload), authors, categories and users, plus a search and import tool for Project Gutenberg books through the Gutendex API. Every admin route sits behind `protect` and `restrictTo("admin")`.

## Tech stack

| Layer | Technology |
|-------|------------|
| Frontend | Angular 22 (standalone components, signals), RxJS, Bootstrap 5, @ngx-translate |
| Backend | Node.js, Express 5, Mongoose 9 |
| Database | MongoDB Atlas |
| Auth | JWT + bcryptjs, email verification codes through Nodemailer |
| Uploads | Multer + Cloudinary |
| Validation | Yup |
| Hardening | Helmet, express-rate-limit, CORS whitelist |

## Architecture

The repo deploys as one Vercel project with two services (see `vercel.json`): the Angular SPA answers every route, and `/api/*` is rewritten to the Express service. MongoDB Atlas holds the data, Cloudinary holds uploaded covers, and mail goes out over SMTP.

```mermaid
graph TD
  Browser[Browser / Phone] -->|HTTPS| Vercel[Vercel]
  Vercel -->|/| SPA[Angular 22 SPA]
  Vercel -->|/api/*| API[Express 5 API]
  API -->|Mongoose| Atlas[(MongoDB Atlas)]
  API -->|Uploads| Cloudinary[Cloudinary]
  API -->|Mail| SMTP[(SMTP / Nodemailer)]
```

Data model, as the collections sit in `back/features`:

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

## Project structure

```
front/                      Angular 22 SPA
  src/app/pages/            routed pages: home, books (catalogue), book-details,
                            reader, my-library, report, auth/login, auth/signup, error, admin/*
  src/app/components/       navbar, book-card, book-cover, language-switcher, ...
  src/app/services/         API services
  src/app/guard/            route guards
  src/app/interceptor/      auth and error interceptors
  src/app/layouts/          main and admin layouts
  scripts/set-env.js        writes API_URL into the build for Vercel
back/                       Express 5 API
  server.js                 connectDB() then app.listen(PORT)
  app.js                    middleware, routers under /api/v1, 404, global error
  config/                   connectDB, cloudinary
  middleware/               validator, globalError, auth (protect + restrictTo)
  validations/              Yup schemas per feature
  utils/                    AppError, ApiFeatures, sendEmail, filterFields
  features/                 auth, user, author, book, page, category, readingProgress,
                            readingHistory, recommendation, reports, admin
  scripts/                  import and maintenance scripts
docs/                       deployment guide and screenshots
vercel.json                 two-service Vercel config (front + back)
```

## Run it locally

### Backend (`back/`)

```bash
cd back
npm install
cp .env.example .env   # fill in the values
npm start              # node server.js
npm run dev            # nodemon
npm run import:books   # load the book data
```

### Frontend (`front/`)

```bash
cd front
npm install
npm start              # ng serve on http://localhost:4200
npm run build          # production build
npm run build:vercel   # set-env.js then ng build, used by Vercel
```

## Environment variables

Backend (`back/.env`, names only):

`PORT`, `MONGO_URI`, `MONGO_URI_TEST`, `ENVIRONMENT`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `SALT_ROUNDS`, `CLIENT_URL`, `FRONTEND_URL`, `MAIL_HOST`, `USER_EMAIL`, `USER_PASS`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`

Frontend: `API_URL`, injected at build time by `front/scripts/set-env.js`.

`CLIENT_URL` is the CORS whitelist. It takes a comma-separated list and must contain the exact origin the browser uses, with no trailing slash, or every `POST` is rejected while `GET` still works. That difference is easy to miss because same-origin `GET` requests carry no `Origin` header.

## API

Base path `/api/v1`.

| Group | Routes |
|-------|--------|
| Auth | `POST /auth/signup`, `/auth/login`, `/auth/confirm-email`, `/auth/resend-verification`, `/auth/forgot-password`, `/auth/reset-password/:token` |
| Books | `GET /books`, `GET /books/:id`, `POST /books/:id/view`, pages and content under `/books/:id` |
| Me | `GET/PATCH /me`, reading progress, reading history, recommendations, `GET /me/monthly-report?month=YYYY-MM` |
| Public data | `GET /categories`, `GET /authors` |
| Admin | `GET /admin/stats`, `GET /admin/gutendex/search`, `POST /admin/import/gutendex`, `/users`, plus write routes on books, categories and authors |
| Health | `GET /health` (unauthenticated, for platform health checks) |

## Deployment

Both parts run on Vercel from this repo. The root `vercel.json` declares a `front` service (Angular) and a `back` service (Express) inside one project, and sends `/api/*` to the backend, so the browser talks to the API on the same origin. MongoDB Atlas holds the data, Cloudinary holds the images, and mail goes out over SMTP. Services share the project's environment variables.

Two backend variables decide whether the deployment behaves:

- `CLIENT_URL` is the CORS whitelist and must hold the exact origin the browser uses, for example `https://maktabati20.vercel.app`, with no trailing slash. A comma-separated list is accepted. If the live origin is missing, `GET` requests still work because they carry no `Origin` header, while every `POST` comes back as `Not allowed by CORS`.
- `ENVIRONMENT=production` keeps stack traces out of API error responses. The error handler only attaches a stack when the value is `development`.

`docs/DEPLOYMENT.md` still describes an earlier plan with the backend on Render and has not been updated for the Vercel deployment.

## What I learned

- Environment variables must never be committed. Angular compiles the API URL into the bundle, so Vercel needs a build-time script rather than a runtime variable.
- CORS has to match the frontend origin exactly, with no trailing slash, and a comma-separated list is allowed.
- Helmet, rate limiting on `/auth` and the API, and an unauthenticated `/health` endpoint make a deployment easier to live with.

## Roadmap

- Offline reading and downloads
- More reader themes
- Reading challenges and streaks
- Social sharing

## License

MIT, see [LICENSE](LICENSE).
