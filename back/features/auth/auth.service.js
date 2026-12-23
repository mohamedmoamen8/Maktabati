const User = require("../user/user.model.js");
const AppError = require("../../utils/AppError.js");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const sendEmail = require("../../utils/sendEmail.js");

const RESET_TOKEN_TTL_MINUTES = 10;
const OTP_TTL_MINUTES = 10;

const hashOtp = (code) => crypto.createHash("sha256").update(code).digest("hex");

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
    const user = await User.create({ ...userData, emailVerified: false });

    const code = crypto.randomInt(100000, 1000000).toString();
    const expires = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000);
    user.emailVerificationCode = hashOtp(code);
    user.emailVerificationExpires = expires;
    await user.save();

    try {
      const info = await sendEmail(
        user.email,
        "Confirm your Maktabati email",
        user.name,
        code,
      );
      if (!info) throw new Error("Email service is not configured");
    } catch (error) {
      console.error("Failed to send confirmation email:", error.message);
      await User.deleteOne({ _id: user._id });
      throw new AppError(
        "Could not send verification email. Please try again.",
        502,
      );
    }

    return {
      message: "Account created. We sent a confirmation code to your email.",
    };
  }

  static async login(email, password) {
    const user = await User.findOne({ email }).select("+password");

    if (!user || !(await bcrypt.compare(password, user.password))) {
      throw new AppError("Incorrect email or password", 401);
    }

    if (user.emailVerified === false) {
      throw new AppError("Please confirm your email before logging in.", 403);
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

    try {
      await sendEmail(
        user.email,
        "Reset your Maktabati password",
        user.name,
        resetUrl,
      );
    } catch (error) {
      console.error("Failed to send reset email:", error.message);
      if (process.env.ENVIRONMENT !== "production") {
        console.log(`[dev] Password reset link for ${user.email}: ${resetUrl}`);
      }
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

  static async confirmEmail(email, code) {
    const user = await User.findOne({ email }).select(
      "+emailVerificationCode +emailVerificationExpires",
    );

    if (!user || !user.emailVerificationCode) {
      throw new AppError("Invalid or expired code", 400);
    }

    const isValid =
      user.emailVerificationCode === hashOtp(code) &&
      user.emailVerificationExpires > new Date();

    if (!isValid) throw new AppError("Invalid or expired code", 400);

    const confirmed = await User.findOneAndUpdate(
      { _id: user._id },
      {
        $set: { emailVerified: true },
        $unset: { emailVerificationCode: "", emailVerificationExpires: "" },
      },
      { new: true },
    );

    if (!confirmed) throw new AppError("Invalid or expired code", 400);

    const token = this.#generateToken(confirmed._id);

    return { user: confirmed, token };
  }

  static async resendVerification(email) {
    const message =
      "If an account with that email exists, a new code has been sent.";

    const user = await User.findOne({ email });
    if (!user || user.emailVerified === true) return { message };

    const code = crypto.randomInt(100000, 1000000).toString();
    const expires = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000);
    user.emailVerificationCode = hashOtp(code);
    user.emailVerificationExpires = expires;
    await user.save();

    try {
      const info = await sendEmail(
        user.email,
        "Confirm your Maktabati email",
        user.name,
        code,
      );
      if (!info) throw new Error("Email service is not configured");
    } catch (error) {
      console.error("Failed to send confirmation email:", error.message);
    }

    return { message };
  }
}

module.exports = AuthService;
