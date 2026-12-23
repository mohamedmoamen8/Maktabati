const User = require("../user/user.model.js");
const AppError = require("../../utils/AppError.js");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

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
}

module.exports = AuthService;
