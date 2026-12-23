const User = require("../user/user.model.js");
const AppError = require("../../utils/AppError.js");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const sendEmail = require("../../utils/sendEmail.js");

const RESET_TOKEN_TTL_MINUTES = 60;

class AuthService {
  static #allowedFields(obj, ...fields) {
    const newObj = {};
    fields.forEach((field) => {
      if (obj[field] !== undefined) {
        newObj[field] = obj[field];
      }
    });
    return newObj;
  }

  static #generateToken(userId) {
    return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || "7d",
    });
  }

  static async signup(body) {
    const { name, email, password } = body;
    const existingUser = await User.findOne({ email });
    if (existingUser) throw new AppError("This email already exists", 409);

    const userData = this.#allowedFields(
      body,
      "name",
      "email",
      "password",
      "favoriteCategories",
    );
    const user = await User.create(userData);
    const token = this.#generateToken(user._id);

    return { user, token };
  }

  static async login(email, password) {
    const user = await User.findOne({ email }).select("+password");

    if (!user || !(await bcrypt.compare(password, user.password))) {
      throw new AppError("Incorrect email or password", 401);
    }

    const token = this.#generateToken(user._id);

    return { user, token };
  }

  static async forgotPassword(email) {
    const message =
      "If an account with that email exists, a reset link has been sent.";

    const user = await User.findOne({ email });
    if (!user) return { message };

    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
    const expires = new Date(
      Date.now() + RESET_TOKEN_TTL_MINUTES * 60 * 1000,
    );

    user.passwordResetToken = tokenHash;
    user.passwordResetExpires = expires;
    await user.save();

    const frontendUrl =
      process.env.FRONTEND_URL ||
      (process.env.CLIENT_URL || "").split(",")[0].trim() ||
      "http://localhost:4200";
    const resetUrl = `${frontendUrl}/reset-password?token=${rawToken}`;

    const html = `
      <p>You requested a password reset.</p>
      <p><a href="${resetUrl}">Click here</a> to set a new password.</p>
      <p>This link expires in ${RESET_TOKEN_TTL_MINUTES} minutes.</p>
      <p>If you did not request this, you can ignore this message.</p>
    `;

    const sent = await sendEmail(
      user.email,
      "Reset your Maktabati password",
      html,
    );
    if (!sent) {
      console.log(`[dev] Password reset link for ${user.email}: ${resetUrl}`);
    }

    return { message };
  }

  static async resetPassword(token, password) {
    if (!token) throw new AppError("Reset token is required", 400);

    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const user = await User.findOne({
      passwordResetToken: tokenHash,
      passwordResetExpires: { $gt: new Date() },
    }).select("+password");

    if (!user) throw new AppError("Invalid or expired reset token", 400);

    user.password = password;
    await user.save();

    await User.updateOne(
      { _id: user._id },
      { $unset: { passwordResetToken: "", passwordResetExpires: "" } },
    );

    return { message: "Password updated successfully" };
  }
}

module.exports = AuthService;
