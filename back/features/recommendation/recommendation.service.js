const mongoose = require("mongoose");
const Book = require("../book/book.model");
const ReadingProgress = require("../readingProgress/readingProgress.model");
const ReadingHistory = require("../readingHistory/readingHistory.model");

class RecommendationService {
  static async #topGroups(userId, groupField, unwindCategories = false) {
    const pipeline = [
      { $match: { user: new mongoose.Types.ObjectId(userId) } },
      {
        $lookup: {
          from: "books",
          localField: "book",
          foreignField: "_id",
          as: "bookDoc",
        },
      },
      { $unwind: "$bookDoc" },
    ];
    if (unwindCategories) {
      pipeline.push({ $unwind: "$bookDoc.categories" });
    }
    pipeline.push(
      { $group: { _id: groupField, score: { $sum: "$pagesRead" } } },
      { $sort: { score: -1 } },
      { $limit: 3 },
    );
    return ReadingHistory.aggregate(pipeline);
  }

  static async getRecommendations(userId, limit = 10) {
    const startedBookIds = await ReadingProgress.distinct("book", {
      user: userId,
    });
    const historyCount = await ReadingHistory.countDocuments({ user: userId });

    const notStartedId = {
      _id: mongoose.trusted({ $nin: [...startedBookIds] }),
      totalPages: mongoose.trusted({ $gt: 0 }),
    };

    if (historyCount === 0) {
      return Book.find(notStartedId)
        .sort("-readsCount -viewsCount")
        .limit(limit)
        .populate("categories", "name slug");
    }

    const topCategoryGroups = await this.#topGroups(
      userId,
      "$bookDoc.categories",
      true,
    );
    const topAuthorGroups = await this.#topGroups(userId, "$bookDoc.author");

    const categoryIds = topCategoryGroups
      .map((group) => group._id)
      .filter(Boolean);
    const authorIds = topAuthorGroups.map((group) => group._id).filter(Boolean);

    let recommendations = [];
    if (categoryIds.length > 0) {
      recommendations = await Book.find({
        categories: mongoose.trusted({ $in: categoryIds }),
        ...notStartedId,
      })
        .sort("-readsCount -viewsCount")
        .limit(limit)
        .populate("categories", "name slug");
    }

    if (recommendations.length === 0 && authorIds.length > 0) {
      recommendations = await Book.find({
        author: mongoose.trusted({ $in: authorIds }),
        ...notStartedId,
      })
        .sort("-readsCount -viewsCount")
        .limit(limit)
        .populate("categories", "name slug");
    }

    if (recommendations.length === 0) {
      recommendations = await Book.find(notStartedId)
        .sort("-readsCount -viewsCount")
        .limit(limit)
        .populate("categories", "name slug");
    }

    return recommendations;
  }
}

module.exports = RecommendationService;
