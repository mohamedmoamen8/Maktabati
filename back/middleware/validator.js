const AppError = require("../utils/AppError");

const validator =
  (schema, source = "body") =>
  async (req, res, next) => {
    try {
      const validatedData = await schema.validate(req[source], {
        abortEarly: false,
        stripUnknown: true,
      });
      if (source === "query") {
        req.queryData = validatedData;
      } else {
        req[source] = validatedData;
      }
      next();
    } catch (error) {
      next(new AppError(error?.errors?.join(", ") || "Validation error", 400));
    }
  };

module.exports = validator;
