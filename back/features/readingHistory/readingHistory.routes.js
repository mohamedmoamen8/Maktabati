const express = require("express");
const router = express.Router();
const readingHistoryCtrl = require("./readingHistory.controller");
const {
  historyQuerySchema,
} = require("../../validations/readingHistory.validations");
const validate = require("../../middleware/validator");
const { protect } = require("../../middleware/auth");

router
  .route("/history")
  .get(
    protect,
    validate(historyQuerySchema, "query"),
    readingHistoryCtrl.getMyHistory,
  );

module.exports = router;
