const express = require("express");
const router = express.Router();
const adminRouter = express.Router();
const userCtrl = require("./user.controller");
const {
  usersQuerySchema,
  updateUserRoleSchema,
} = require("../../validations/users.validations");
const validate = require("../../middleware/validator");
const { protect, restrictTo } = require("../../middleware/auth");

router.route("/me").get(protect, userCtrl.getMe);

adminRouter
  .route("/")
  .get(
    protect,
    restrictTo("admin"),
    validate(usersQuerySchema, "query"),
    userCtrl.getAllUsers,
  );

adminRouter
  .route("/:id/role")
  .patch(
    protect,
    restrictTo("admin"),
    validate(updateUserRoleSchema),
    userCtrl.updateUserRole,
  );

module.exports = router;
module.exports.adminRouter = adminRouter;
