const express = require("express");
const router = express.Router();
const readingProgressCtrl = require("./readingProgress.controller");
const {
  progressParamsSchema,
  updateProgressSchema,
  progressQuerySchema,
} = require("../../validations/readingProgress.validations");
const validate = require("../../middleware/validator");
const { protect } = require("../../middleware/auth");

router
  .route("/:id/progress")
  .put(
    protect,
    validate(progressParamsSchema, "params"),
    validate(updateProgressSchema),
    readingProgressCtrl.upsertProgress,
  );

router
  .route("/progress")
  .get(
    protect,
    validate(progressQuerySchema, "query"),
    readingProgressCtrl.getMyProgress,
  );

module.exports = router;
