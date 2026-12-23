const express = require("express");
const router = express.Router();
const authCtrl = require("./auth.controller");
const {
  signupSchema,
  loginSchema,
} = require("../../validations/auth.validations");
const validate = require("../../middleware/validator");

router.route("/signup").post(validate(signupSchema), authCtrl.signup);

router.route("/login").post(validate(loginSchema), authCtrl.login);

module.exports = router;
