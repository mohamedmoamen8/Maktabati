# Structure — Maktabati Frontend (Angular)

- Keep `src/app/components/` for reusable UI: `book-card`, `book-cover`, `language-switcher`, `navbar`, `skeleton`, `toast`.
- Keep `src/app/pages/` for routed pages: `auth/login`, `auth/signup`, `book-details`, `books`, `error`, `home`, `my-library`, `reader`, `report`.
- Keep `src/app/services/`, `src/app/guard/`, `src/app/interceptor/`, `src/app/layouts/`, and `src/app/models/` at the app root; there is no `core/`, `shared/`, or `features/`.
- Use one `src/app/app.routes.ts` with a `MainLayout` parent and `loadComponent` children; do not create per-feature route files.
- Keep the root `App` as the shell (`router-outlet` + `<app-toast>`); use `MainLayout` for navbar + `router-outlet`.
- The reader and auth pages currently render inside MainLayout (navbar visible). Do not change this unless asked.
- Put environments in `src/environments/`. Read the API base URL from there, never hardcode it in services.
- Put translations in `src/assets/i18n/en.json` and `ar.json`. Put static assets in `src/assets/` and `public/`.
- New feature checklist:
  1. Create the component/page/service files.
  2. Add the route in `app.routes.ts`.
  3. Add translation keys to both JSON files.
  4. List every file touched.
