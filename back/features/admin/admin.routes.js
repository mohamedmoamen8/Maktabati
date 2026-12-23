const express = require("express");
const router = express.Router();
const adminCtrl = require("./admin.controller");
const {
  importGutendexSchema,
  gutendexSearchSchema,
} = require("../../validations/admin.validations");
const validate = require("../../middleware/validator");
const { protect, restrictTo } = require("../../middleware/auth");

router
  .route("/import/gutendex")
  .post(
    protect,
    restrictTo("admin"),
    validate(importGutendexSchema),
    adminCtrl.importGutendex,
  );

router
  .route("/gutendex/search")
  .get(
    protect,
    restrictTo("admin"),
    validate(gutendexSearchSchema, "query"),
    adminCtrl.searchGutendex,
  );

router.route("/stats").get(protect, restrictTo("admin"), adminCtrl.getStats);

module.exports = router;
