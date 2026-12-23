const express = require("express");
const router = express.Router();
const reportsCtrl = require("./reports.controller");
const {
  monthlyReportQuerySchema,
} = require("../../validations/reports.validations");
const validate = require("../../middleware/validator");
const { protect } = require("../../middleware/auth");

router
  .route("/monthly-report")
  .get(
    protect,
    validate(monthlyReportQuerySchema, "query"),
    reportsCtrl.getMonthlyReport,
  );

module.exports = router;
