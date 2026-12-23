# Structure — Maktabati (Node/Express 5/Mongoose API)

- Keep `server.js` as entry point only: `connectDB()` then `app.listen(PORT)`.
- Keep `app.js` for middleware, mounting routers under `/api/v1`, 404 handler, global error middleware.
- Put DB and upload config in `config/`: `connectDB.js`, `cloudinary.js`.
- Put reusable middleware in `middleware/`: `validator.js`, `globalError.js`, `auth.js` (`protect` + `restrictTo`).
- Put Yup schemas in `validations/<feature>.validations.js`.
- Put shared helpers in `utils/`: `AppError.js`, `ApiFeatures.js`, `sendEmail.js`, `filterFields.js`.
- Put each feature in `features/<name>/`:
  - `<name>.model.js`
  - `<name>.service.js`
  - `<name>.controller.js`
  - `<name>.routes.js`
- Give auth no model. Use the user model from `features/user/`.
- Mount every new router in `app.js` under `/api/v1`.
- New feature checklist:
  1. Create the model.
  2. Create the service.
  3. Create the controller.
  4. Create the routes.
  5. Create the validation schema.
  6. Mount the router in `app.js`.
  7. List every file touched.
