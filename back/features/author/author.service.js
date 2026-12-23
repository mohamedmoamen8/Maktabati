const mongoose = require("mongoose");
const Author = require("./author.model");
const Book = require("../book/book.model");
const AppError = require("../../utils/AppError");
const ApiFeatures = require("../../utils/ApiFeatures");

class AuthorService {
  static #allowedFields(obj, ...fields) {
    const newObj = {};
    fields.forEach((field) => {
      if (obj[field] !== undefined) {
        newObj[field] = obj[field];
      }
    });
    return newObj;
  }

  static async getAllAuthors(query = {}) {
    const features = new ApiFeatures(Author.find(), query)
      .filter()
      .sort()
      .fieldsLimiting()
      .pagination()
      .search();

    const authors = await features.query;
    const total = await Author.countDocuments(
      mongoose.trusted({ ...features.filterquery, ...features.searchQuery }),
    );

    return { authors, total, page: features.page };
  }

  static async getAuthorById(id) {
    const author = await Author.findById(id);
    if (!author) {
      throw new AppError("Author not found", 404);
    }
    return author;
  }

  static async createAuthor(authorData) {
    const filteredData = this.#allowedFields(
      authorData,
      "name",
      "bio",
      "imageUrl",
    );
    const author = new Author(filteredData);
    await author.save();
    return author;
  }

  static async updateAuthor(id, updateData) {
    const filteredData = this.#allowedFields(
      updateData,
      "name",
      "bio",
      "imageUrl",
    );
    const author = await Author.findByIdAndUpdate(id, filteredData, {
      returnDocument: "after",
      runValidators: true,
    });
    if (!author) {
      throw new AppError("Author not found", 404);
    }
    return author;
  }

  static async deleteAuthor(id) {
    const inUse = await Book.exists({ author: id });
    if (inUse) {
      throw new AppError(
        "Cannot delete author: it is used by one or more books",
        409,
      );
    }
    const author = await Author.findByIdAndDelete(id);
    if (!author) {
      throw new AppError("Author not found", 404);
    }
    return author;
  }

  static async findOrCreateByName(name) {
    let author = await Author.findOne({ name });
    if (!author) {
      author = await Author.create({ name });
    }
    return author;
  }
}

module.exports = AuthorService;
