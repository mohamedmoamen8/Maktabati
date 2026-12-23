const mongoose = require("mongoose");
const ReadingHistory = require("./readingHistory.model");
const ApiFeatures = require("../../utils/ApiFeatures");

class ReadingHistoryService {
  static async recordProgress(userId, bookId, pagesRead, minutes) {
    return ReadingHistory.create({
      user: userId,
      book: bookId,
      pagesRead,
      minutes,
      date: new Date(),
    });
  }

  static async getMyHistory(userId, query = {}) {
    const apiQuery = { ...query };
    if (!apiQuery.sort) {
      apiQuery.sort = "-date";
    }
    const features = new ApiFeatures(
      ReadingHistory.find({ user: userId }),
      apiQuery,
    )
      .filter()
      .sort()
      .fieldsLimiting()
      .pagination();

    const history = await features.query.populate({
      path: "book",
      select: "title slug author coverUrl totalPages",
      populate: { path: "author", select: "name slug imageUrl" },
    });
    const total = await ReadingHistory.countDocuments(
      mongoose.trusted({ user: userId, ...features.filterquery }),
    );

    return { history, total, page: features.page };
  }
}

module.exports = ReadingHistoryService;
