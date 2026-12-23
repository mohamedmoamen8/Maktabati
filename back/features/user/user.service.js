const User = require("./user.model");
const AppError = require("../../utils/AppError");
const ApiFeatures = require("../../utils/ApiFeatures");

class UserService {
  static async getUserById(id) {
    const user = await User.findById(id);
    if (!user) {
      throw new AppError("User not found", 404);
    }
    return user;
  }

  static async getMe(id) {
    return this.getUserById(id);
  }

  static async getAllUsers(query) {
    const features = new ApiFeatures(User.find(), query)
      .filter()
      .sort()
      .fieldsLimiting()
      .pagination();
    const users = await features.query;
    const total = await User.countDocuments(features.filterquery);
    return { users, total, page: features.page };
  }

  static async updateUserRole(id, role, currentUserId) {
    if (id === currentUserId && role !== "admin") {
      throw new AppError("You cannot remove your own admin role", 403);
    }
    const user = await User.findById(id);
    if (!user) {
      throw new AppError("User not found", 404);
    }
    user.role = role;
    await user.save();
    return user;
  }
}

module.exports = UserService;
