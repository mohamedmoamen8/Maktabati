const express = require("express");
const router = express.Router();
const bookCtrl = require("./book.controller");
const contentCtrl = require("./content.controller");
const {
  updateBookSchema,
  addBookSchema,
  booksQuerySchema,
  bookParamsSchema,
} = require("../../validations/books.validations");
const validate = require("../../middleware/validator");
const { protect, restrictTo, optionalAuth } = require("../../middleware/auth");
const { upload } = require("../../config/cloudinary");
const multer = require("multer");

const contentUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
}).single("file");

const conditionalContentUpload = (req, res, next) => {
  const ct = req.headers["content-type"] || "";
  if (ct.startsWith("multipart/")) {
    return contentUpload(req, res, (err) => {
      if (err) return next(err);
      next();
    });
  }
  next();
};

router
  .route("/")
  .get(optionalAuth, validate(booksQuerySchema, "query"), bookCtrl.getAllBooks)
  .post(
    protect,
    restrictTo("admin"),
    upload("books").single("image"),
    validate(addBookSchema),
    bookCtrl.createBook,
  );

router
  .route("/:id")
  .get(validate(bookParamsSchema, "params"), bookCtrl.getBookById)
  .patch(
    protect,
    restrictTo("admin"),
    validate(bookParamsSchema, "params"),
    upload("books").single("image"),
    validate(updateBookSchema),
    bookCtrl.updateBook,
  )
  .delete(
    protect,
    restrictTo("admin"),
    validate(bookParamsSchema, "params"),
    bookCtrl.deleteBook,
  );

router
  .route("/:id/content")
  .post(
    protect,
    restrictTo("admin"),
    validate(bookParamsSchema, "params"),
    conditionalContentUpload,
    contentCtrl.uploadContent,
  );

router
  .route("/:id/view")
  .post(validate(bookParamsSchema, "params"), bookCtrl.incrementView);

router
  .route("/:id/progress")
  .get(protect, validate(bookParamsSchema, "params"), bookCtrl.getBookProgress);

module.exports = router;
