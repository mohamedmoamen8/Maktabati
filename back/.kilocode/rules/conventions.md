# Conventions — Maktabati

## General
- Use CommonJS only. No ESM, no TypeScript.
- Use 2-space indent, double quotes, semicolons.
- Run prettier on every changed file.
- Use correct spelling in all new names. No typos.
- Add few comments, only where non-obvious.

## Request flow
- Follow this flow: routes → validate(schema) → controller → service → model → globalError.
- Keep controllers thin: `exports.verbNoun = async (req, res) => { ... }`.
- Use no try/catch and no `next` in controllers. Let Express 5 forward async errors.
- Never query Mongoose from controllers.
- Never touch `req`/`res` in services.

## Services
- Write services as classes with `static async` methods only.
- Whitelist input with `static #allowedFields(obj, ...fields)` before create/update.
- Throw `new AppError(message, statusCode)` — message FIRST. Never throw plain `new Error`.

## Responses
- Return `{ success: true, data }`.
- Return lists as `{ success: true, results, total, page, data }`.
- Use status codes: 200 read/update/delete, 201 create, 400 validation, 401 auth, 404 not found, 409 duplicate.

## Validation
- Validate with Yup via `validate(schema, source)` where source is `"body"`, `"query"`, or `"params"`.
- Make update schemas by taking the create schema fields and making them all optional.

## Lists
- Use `ApiFeatures` on list endpoints: `filter().sort().fieldsLimiting().pagination().search()`.

## Models
- Name models PascalCase singular. Name fields camelCase.
- Set `timestamps: true` on every schema.
- Add `isDeleted` (`select: false`, default `false`) where soft delete is needed.
- Add a `pre(/^find/)` hook to filter out deleted documents where soft delete is used.

## Security / config
- Keep `mongoose.set("sanitizeFilter", true)` on.
- Wrap trusted internal operators with `mongoose.trusted({...})`.
- Read all config from `process.env`.
- Keep `.env.example` with variable names only. Never commit secrets.
