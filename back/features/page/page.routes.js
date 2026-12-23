const express = require("express");
const router = express.Router();
const pageCtrl = require("./page.controller");
const { pageParamsSchema } = require("../../validations/pages.validations");
const validate = require("../../middleware/validator");

router
  .route("/:id/pages/:number")
  .get(validate(pageParamsSchema, "params"), pageCtrl.getPage);

module.exports = router;
