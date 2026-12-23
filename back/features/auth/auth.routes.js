const express = require("express");
const router = express.Router();
const authCtrl = require("./auth.controller");
const {
  signupSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} = require("../../validations/auth.validations");
const validate = require("../../middleware/validator");

router.route("/signup").post(validate(signupSchema), authCtrl.signup);

router.route("/login").post(validate(loginSchema), authCtrl.login);

router
  .route("/forgot-password")
  .post(validate(forgotPasswordSchema), authCtrl.forgotPassword);

router
  .route("/reset-password/:token")
  .post(validate(resetPasswordSchema), authCtrl.resetPassword);

module.exports = router;
