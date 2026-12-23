const mongoose = require("mongoose");
const slugify = require("slugify");
const Book = require("./book.model");
const Page = require("../page/page.model");
const Category = require("../category/category.model");
const Author = require("../author/author.model");
const ReadingProgress = require("../readingProgress/readingProgress.model");
const ReadingHistory = require("../readingHistory/readingHistory.model");
const AppError = require("../../utils/AppError");
const ApiFeatures = require("../../utils/ApiFeatures");

const sortMap = {
  mostRead: "-readsCount",
  mostViewed: "-viewsCount",
  newest: "-createdAt",
};

const isObjectId = (v) => typeof v === "string" && /^[0-9a-fA-F]{24}$/.test(v);

class BookService {
  static #allowedFields(obj, ...fields) {
    const newObj = {};
    fields.forEach((field) => {
      if (obj[field] !== undefined) {
        newObj[field] = obj[field];
      }
    });
    return newObj;
  }

  static async #resolveAuthor(author) {
    if (isObjectId(author)) {
      const existing = await Author.findById(author);
      if (!existing) {
        throw new AppError("Author not found", 404);
      }
      return author;
    }
    const found = await Author.findOne({ name: author });
    if (found) return found._id;
    const created = await Author.create({ name: author });
    return created._id;
  }

  static async #uniqueSlug(title) {
    let slug = slugify(title, { lower: true, strict: true });
    let candidate = slug;
    let counter = 2;
    while (await Book.exists({ slug: candidate })) {
      candidate = `${slug}-${counter}`;
      counter += 1;
    }
    return candidate;
  }

  static async getAllBooks(query = {}, user = null) {
    const apiQuery = { ...query };
    const categoryParam = apiQuery.category;
    delete apiQuery.category;
    const search = apiQuery.search;
    delete apiQuery.search;
    const languageParam = apiQuery.language;
    delete apiQuery.language;
    const contentParam = apiQuery.content;
    delete apiQuery.content;
    const includeEmpty =
      apiQuery.includeEmpty === "true" || apiQuery.includeEmpty === true;
    delete apiQuery.includeEmpty;
    if (apiQuery.sort) {
      apiQuery.sort = sortMap[apiQuery.sort] || apiQuery.sort;
    }

    // Determine if user is admin (for includeEmpty)
    const isAdmin = user && user.role === "admin";

    let authorIds = [];
    if (search) {
      const authors = await Author.find({
        name: mongoose.trusted({ $regex: search, $options: "i" }),
      }).select("_id");
      authorIds = authors.map((author) => author._id);
    }

    let categoryId;
    if (categoryParam) {
      if (/^[0-9a-fA-F]{24}$/.test(categoryParam)) {
        categoryId = categoryParam;
      } else {
        const category = await Category.findOne({
          $or: [{ slug: categoryParam }, { name: categoryParam }],
        });
        if (!category) {
          return { books: [], total: 0, page: parseInt(apiQuery.page) || 1 };
        }
        categoryId = category._id;
      }
    }

    // Base filter: exclude books with no content unless admin with includeEmpty
    const baseFilter = {};
    if (!isAdmin || !includeEmpty) {
      baseFilter.totalPages = mongoose.trusted({ $gt: 0 });
    }
    if (contentParam === "missing") {
      baseFilter.totalPages = mongoose.trusted({ $lte: 0 });
    }
    if (languageParam) {
      baseFilter.language = languageParam;
    }

    const features = new ApiFeatures(Book.find(baseFilter), apiQuery)
      .filter()
      .sort()
      .fieldsLimiting()
      .pagination();

    if (search) {
      const regex = new RegExp(search, "i");
      const searchObject = {
        $or: [
          { title: regex },
          { description: regex },
          { author: mongoose.trusted({ $in: authorIds }) },
        ],
      };
      features.searchQuery = mongoose.trusted(searchObject);
      features.query = features.query.find(mongoose.trusted(searchObject));
    }

    if (categoryId) {
      features.query = features.query.find({ categories: categoryId });
    }

    const books = await features.query
      .populate("categories", "name slug")
      .populate("author", "name slug bio imageUrl");
    const total = await Book.countDocuments(
      mongoose.trusted({
        ...baseFilter,
        ...features.filterquery,
        ...(categoryId ? { categories: categoryId } : {}),
        ...features.searchQuery,
      }),
    );

    return { books, total, page: features.page };
  }

  static async getBookById(id) {
    const book = await Book.findById(id)
      .populate("categories", "name slug")
      .populate("author", "name slug bio imageUrl");
    if (!book) {
      throw new AppError("Book not found", 404);
    }
    return book;
  }

  static async incrementView(id) {
    const book = await Book.findByIdAndUpdate(
      id,
      { $inc: { viewsCount: 1 } },
      { returnDocument: "after" },
    );
    if (!book) {
      throw new AppError("Book not found", 404);
    }
    return { success: true };
  }

  static async getProgressForBook(userId, bookId) {
    const progress = await ReadingProgress.findOne({
      user: userId,
      book: bookId,
    });
    return progress;
  }

  static async createBook(bookData, file) {
    const filteredData = this.#allowedFields(
      bookData,
      "title",
      "author",
      "subjects",
      "description",
      "language",
      "categories",
      "themeColor",
      "totalPages",
      "source",
    );
    filteredData.author = await this.#resolveAuthor(filteredData.author);
    if (file) {
      filteredData.coverUrl = file.path;
    }
    filteredData.slug = await this.#uniqueSlug(filteredData.title);
    const book = new Book(filteredData);
    await book.save();
    return book.populate([
      { path: "categories", select: "name slug" },
      { path: "author", select: "name slug bio imageUrl" },
    ]);
  }

  static async updateBook(id, updateData, file) {
    const filteredData = this.#allowedFields(
      updateData,
      "title",
      "author",
      "subjects",
      "description",
      "language",
      "categories",
      "themeColor",
      "totalPages",
      "source",
    );
    if (filteredData.author) {
      filteredData.author = await this.#resolveAuthor(filteredData.author);
    }
    if (file) {
      filteredData.coverUrl = file.path;
    }
    if (filteredData.title) {
      filteredData.slug = await this.#uniqueSlug(filteredData.title);
    }
    const book = await Book.findByIdAndUpdate(id, filteredData, {
      returnDocument: "after",
      runValidators: true,
    })
      .populate("categories", "name slug")
      .populate("author", "name slug bio imageUrl");
    if (!book) {
      throw new AppError("Book not found", 404);
    }
    return book;
  }

  static async deleteBook(id) {
    const book = await Book.findById(id);
    if (!book) {
      throw new AppError("Book not found", 404);
    }
    await Promise.all([
      Book.deleteOne({ _id: id }),
      Page.deleteMany({ book: id }),
      ReadingProgress.deleteMany({ book: id }),
      ReadingHistory.deleteMany({ book: id }),
    ]);
    return null;
  }
}

module.exports = BookService;
