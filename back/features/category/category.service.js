const mongoose = require("mongoose");
const Category = require("./category.model");
const Book = require("../book/book.model");
const AppError = require("../../utils/AppError");
const ApiFeatures = require("../../utils/ApiFeatures");

class CategoryService {
  static #allowedFields(obj, ...fields) {
    const newObj = {};
    fields.forEach((field) => {
      if (obj[field] !== undefined) {
        newObj[field] = obj[field];
      }
    });
    return newObj;
  }

  static async getAllCategories(query) {
    const includeEmpty = query.includeEmpty === "true";
    const { includeEmpty: _unused, ...apiQuery } = query;
    let match = {};
    if (!includeEmpty) {
      const usedCategoryIds = await Book.distinct("categories");
      match = { _id: mongoose.trusted({ $in: usedCategoryIds }) };
    }
    const features = new ApiFeatures(Category.find(match), apiQuery)
      .filter()
      .sort()
      .fieldsLimiting()
      .pagination()
      .search();
    const categories = await features.query;
    const total = await Category.countDocuments({
      ...match,
      ...features.filterquery,
      ...features.searchQuery,
    });
    return { categories, total, page: features.page };
  }

  static async getCategoryById(id) {
    const category = await Category.findById(id);
    if (!category) {
      throw new AppError("Category not found", 404);
    }
    return category;
  }

  static async createCategory(categoryData) {
    const filteredData = this.#allowedFields(categoryData, "name");
    const category = new Category(filteredData);
    return await category.save();
  }

  static async updateCategory(id, updateData) {
    const filteredData = this.#allowedFields(updateData, "name");
    const category = await Category.findByIdAndUpdate(id, filteredData, {
      returnDocument: "after",
      runValidators: true,
    });
    if (!category) {
      throw new AppError("Category not found", 404);
    }
    return category;
  }

  static async deleteCategory(id) {
    const inUse = await Book.exists({ categories: id });
    if (inUse) {
      throw new AppError(
        "Cannot delete category: it is used by one or more books",
        409,
      );
    }
    const category = await Category.findByIdAndDelete(id);
    if (!category) {
      throw new AppError("Category not found", 404);
    }
    return category;
  }
}

module.exports = CategoryService;
