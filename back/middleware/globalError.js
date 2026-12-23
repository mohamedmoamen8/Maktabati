const AppError = require("../utils/AppError");

const globalErrorHandler = (err, req, res, next) => {
  let error = err;

  if (error.kind == "ObjectId")
    error = new AppError(`this id ${error.value} is not valid mongo id`, 400);

  if (error.code == 11000) {
    const message = `duplicate value entered for ${Object.entries(error.keyValue)[0][0]} field, please choose another value and its value ${Object.entries(error.keyValue)[0][1]}`;
    error = new AppError(message, 409);
  }

  if (error.name == "ValidationError")
    error = new AppError(
      Object.values(error.errors)
        .map((val) => val.message)
        .join(", "),
      400,
    );

  if (error.name === "MulterError") {
    error = new AppError(error.message, 400);
  }

  if (error.name === "JsonWebTokenError") {
    error = new AppError("Invalid token. Please log in again.", 401);
  }

  if (error.name === "TokenExpiredError") {
    error = new AppError("Your token has expired. Please log in again.", 401);
  }

  const statusCode = error.statusCode || error.http_code || 500;

  if (process.env.ENVIRONMENT === "development") {
    res.status(statusCode).json({
      success: false,
      message: error.message || "Internal Server Error",
      stack: error.stack,
    });
  } else {
    res.status(statusCode).json({
      success: false,
      message: error.message || "Internal Server Error",
    });
  }
};

module.exports = globalErrorHandler;
