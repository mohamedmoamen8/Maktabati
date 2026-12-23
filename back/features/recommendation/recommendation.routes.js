const express = require("express");
const router = express.Router();
const recommendationCtrl = require("./recommendation.controller");
const {
  recommendationsQuerySchema,
} = require("../../validations/recommendations.validations");
const validate = require("../../middleware/validator");
const { protect } = require("../../middleware/auth");

router
  .route("/recommendations")
  .get(
    protect,
    validate(recommendationsQuerySchema, "query"),
    recommendationCtrl.getRecommendations,
  );

module.exports = router;
