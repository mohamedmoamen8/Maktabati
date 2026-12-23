const mongoose = require("mongoose");
const ReadingProgress = require("./readingProgress.model");
const Book = require("../book/book.model");
const AppError = require("../../utils/AppError");
const ApiFeatures = require("../../utils/ApiFeatures");
const ReadingHistoryService = require("../readingHistory/readingHistory.service");

class ReadingProgressService {
  static #allowedFields(obj, ...fields) {
    const newObj = {};
    fields.forEach((field) => {
      if (obj[field] !== undefined) {
        newObj[field] = obj[field];
      }
    });
    return newObj;
  }

  static async upsertProgress(userId, bookId, progressData) {
    const book = await Book.findById(bookId);
    if (!book) {
      throw new AppError("Book not found", 404);
    }

    const filteredData = this.#allowedFields(
      progressData,
      "lastPage",
      "isFinished",
    );
    const existing = await ReadingProgress.findOne({
      user: userId,
      book: bookId,
    });
    const previousLastPage = existing ? existing.lastPage : 0;

    let progress;
    if (!existing) {
      progress = await ReadingProgress.create({
        user: userId,
        book: bookId,
        ...filteredData,
        lastReadAt: new Date(),
      });
      await Book.findByIdAndUpdate(bookId, { $inc: { readsCount: 1 } });
    } else {
      progress = await ReadingProgress.findOneAndUpdate(
        { user: userId, book: bookId },
        { ...filteredData, lastReadAt: new Date() },
        { returnDocument: "after", runValidators: true },
      );
    }

    const pagesRead = Math.max(filteredData.lastPage - previousLastPage, 0);
    const minutes = progressData.minutes ?? pagesRead * 2;
    await ReadingHistoryService.recordProgress(
      userId,
      bookId,
      pagesRead,
      minutes,
    );

    return progress.populate({
      path: "book",
      select: "title slug author coverUrl totalPages",
      populate: { path: "author", select: "name slug imageUrl" },
    });
  }

  static async getMyProgress(userId, query = {}) {
    const apiQuery = { ...query };
    if (!apiQuery.sort) {
      apiQuery.sort = "-lastReadAt";
    }
    const features = new ApiFeatures(
      ReadingProgress.find({ user: userId }),
      apiQuery,
    )
      .filter()
      .sort()
      .fieldsLimiting()
      .pagination();

    const progress = await features.query.populate({
      path: "book",
      select: "title slug author coverUrl totalPages",
      populate: { path: "author", select: "name slug imageUrl" },
    });
    const total = await ReadingProgress.countDocuments(
      mongoose.trusted({ user: userId, ...features.filterquery }),
    );

    return { progress, total, page: features.page };
  }
}

module.exports = ReadingProgressService;
