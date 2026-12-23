const express = require("express");
const router = express.Router();
const authorCtrl = require("./author.controller");
const {
  addAuthorSchema,
  updateAuthorSchema,
  authorsQuerySchema,
} = require("../../validations/authors.validations");
const validate = require("../../middleware/validator");
const { protect, restrictTo } = require("../../middleware/auth");

router
  .route("/")
  .get(validate(authorsQuerySchema, "query"), authorCtrl.getAllAuthors)
  .post(
    protect,
    restrictTo("admin"),
    validate(addAuthorSchema),
    authorCtrl.createAuthor,
  );

router
  .route("/:id")
  .get(authorCtrl.getAuthorById)
  .put(
    protect,
    restrictTo("admin"),
    validate(updateAuthorSchema),
    authorCtrl.updateAuthor,
  )
  .delete(protect, restrictTo("admin"), authorCtrl.deleteAuthor);

module.exports = router;
