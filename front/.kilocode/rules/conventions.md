# Conventions — Maktabati Frontend

## Angular style

- Use standalone components only. No NgModules.
- Use signals for state, `@if`/`@for` control flow, and `inject()` instead of constructor injection.
- Keep TypeScript strict. Never use `any` to silence the compiler.
- Name page/shared components without the `.component` suffix (`home.ts`, `book-card.ts`), services/guards/interceptors with a hyphen (`auth-service.ts`, `auth-guard.ts`, `auth-interceptor.ts`), and models with the `i` prefix (`ibook.ts`); shared API types live in `api-response.ts`.
- Use PascalCase classes, camelCase variables, kebab-case selectors with the `app-` prefix.

## Data flow

- Keep components thin. Put all HTTP calls in services under `src/app/services/`.
- Give every API response an interface in `src/app/models/`. Backend shapes: `{ success, data }`, lists `{ success, results, total, page, data }`.
- Use Signal Forms (`form`, `FieldTree`, `FormField`) for auth with validators and clear translated error messages.
- Let guards handle redirects and interceptors handle auth headers and API errors.

## Bilingual (Arabic default)

- Use `@ngx-translate/core` + `@ngx-translate/http-loader`. Put all user-facing text in `src/assets/i18n/en.json` and `ar.json`. Never hardcode text in templates.
- Keep the current language in `LanguageService` as a signal, persist it in localStorage, and set `<html lang>` plus `<html dir>` (`rtl` for ar, `ltr` for en).
- Swap the Bootstrap stylesheet at runtime: `bootstrap.rtl.min.css` for ar, `bootstrap.min.css` for en.
- Use CSS logical properties only (`margin-inline-start`, `padding-inline-end`, `inset-inline-*`, `text-align: start`). Never use `left`/`right` for layout.
- Show "EN" on the language switcher in Arabic mode and "ع" in English mode.

## Formatting

- Use 2-space indent, double quotes, semicolons. Run Prettier on changed files.
- Add few comments, only where non-obvious.
- Use no inline styles for layout. Use Bootstrap utilities and component CSS.
- Make the smallest change that does what was asked. Do not refactor unrelated code.
