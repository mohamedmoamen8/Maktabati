const express = require("express");
const router = express.Router();
const categoryCtrl = require("./category.controller");
const {
  updateCategorySchema,
  addCategorySchema,
  getCategoriesQuerySchema,
} = require("../../validations/categories.validations");
const validate = require("../../middleware/validator");
const { protect, restrictTo } = require("../../middleware/auth");

router
  .route("/")
  .get(
    validate(getCategoriesQuerySchema, "query"),
    categoryCtrl.getAllCategories,
  )
  .post(
    protect,
    restrictTo("admin"),
    validate(addCategorySchema),
    categoryCtrl.createCategory,
  );

router
  .route("/:id")
  .get(categoryCtrl.getCategoryById)
  .put(
    protect,
    restrictTo("admin"),
    validate(updateCategorySchema),
    categoryCtrl.updateCategory,
  )
  .delete(protect, restrictTo("admin"), categoryCtrl.deleteCategory);

module.exports = router;
