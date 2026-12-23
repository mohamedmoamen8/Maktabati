const mongoose = require("mongoose");
const MonthlyReport = require("./monthlyReport.model");
const ReadingHistory = require("../readingHistory/readingHistory.model");
const ReadingProgress = require("../readingProgress/readingProgress.model");
const Book = require("../book/book.model");
const Category = require("../category/category.model");
const AppError = require("../../utils/AppError");

const MIN_PAGES = 30;
const MAX_RECOMMENDATIONS = 6;
const MIN_BOOKS_PER_AUTHOR = 2;

const readerTitles = {
  fiction: "The Night Detective",
  mystery: "The Quiet Sleuth",
  detective: "The Quiet Sleuth",
  romance: "The Hopeless Romantic",
  fantasy: "The Dragon Dreamer",
  horror: "The Midnight Reader",
  thriller: "The Pulse Chaser",
  suspense: "The Pulse Chaser",
  "science fiction": "The Star Wanderer",
  scifi: "The Star Wanderer",
  history: "The Time Traveller",
  biography: "The Life Collector",
  poetry: "The Verse Wanderer",
  adventure: "The Bold Wanderer",
  "young adult": "The Young Dreamer",
  comedy: "The Cheerful Reader",
  philosophy: "The Deep Thinker",
};

class ReportsService {
  static #currentMonth() {
    const now = new Date();
    const month = String(now.getUTCMonth() + 1).padStart(2, "0");
    return `${now.getUTCFullYear()}-${month}`;
  }

  static #monthRange(month) {
    const [year, monthNumber] = month.split("-").map(Number);
    return {
      start: new Date(Date.UTC(year, monthNumber - 1, 1)),
      end: new Date(Date.UTC(year, monthNumber, 1)),
    };
  }

  static #cosineSimilarity(vectorA, vectorB) {
    let dot = 0;
    let normA = 0;
    let normB = 0;
    vectorA.forEach((value, key) => {
      normA += value * value;
      if (vectorB.has(key)) {
        dot += value * vectorB.get(key);
      }
    });
    vectorB.forEach((value) => {
      normB += value * value;
    });
    if (normA === 0 || normB === 0) {
      return 0;
    }
    return dot / (Math.sqrt(normA) * Math.sqrt(normB));
  }

  static async #tasteCounts(
    userId,
    start,
    end,
    unwindField,
    groupField,
    keyPrefix,
  ) {
    const rows = await ReadingHistory.aggregate([
      {
        $match: {
          user: new mongoose.Types.ObjectId(userId),
          date: mongoose.trusted({ $gte: start, $lt: end }),
        },
      },
      {
        $lookup: {
          from: "books",
          localField: "book",
          foreignField: "_id",
          as: "bookDoc",
        },
      },
      { $unwind: "$bookDoc" },
      { $unwind: { path: unwindField, preserveNullAndEmptyArrays: true } },
      { $group: { _id: groupField, weight: { $sum: "$pagesRead" } } },
    ]);
    const counts = new Map();
    rows.forEach((row) => {
      if (row._id === null || row._id === undefined) return;
      const key =
        keyPrefix === "subj"
          ? `subj:${String(row._id).toLowerCase()}`
          : `cat:${row._id}`;
      counts.set(key, (counts.get(key) || 0) + row.weight);
    });
    return counts;
  }

  static async #buildAuthorVectors() {
    const vectors = new Map();

    const bookCountRows = await Book.aggregate([
      {
        $group: {
          _id: "$author",
          bookCount: { $sum: 1 },
        },
      },
    ]);
    const authorBookCounts = new Map();
    bookCountRows.forEach((row) => {
      if (row._id) {
        authorBookCounts.set(row._id.toString(), row.bookCount);
      }
    });

    const addRow = (authorId, key, count) => {
      const authorKey = authorId.toString();
      const bookCount = authorBookCounts.get(authorKey) || 0;
      if (bookCount < MIN_BOOKS_PER_AUTHOR) return;
      if (!vectors.has(authorKey)) {
        vectors.set(authorKey, new Map());
      }
      const vector = vectors.get(authorKey);
      vector.set(key, (vector.get(key) || 0) + count);
    };

    const categoryRows = await Book.aggregate([
      { $unwind: { path: "$categories", preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: { author: "$author", category: "$categories" },
          count: { $sum: 1 },
        },
      },
    ]);
    categoryRows.forEach((row) => {
      if (row._id.author && row._id.category) {
        addRow(row._id.author, `cat:${row._id.category}`, row.count);
      }
    });

    const subjectRows = await Book.aggregate([
      { $unwind: { path: "$subjects", preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: { author: "$author", subject: "$subjects" },
          count: { $sum: 1 },
        },
      },
    ]);
    subjectRows.forEach((row) => {
      if (row._id.author && row._id.subject) {
        addRow(
          row._id.author,
          `subj:${String(row._id.subject).toLowerCase()}`,
          row.count,
        );
      }
    });

    return { vectors, authorBookCounts };
  }

  static async #populateReport(report) {
    return report.populate([
      { path: "topCategories.category", select: "name slug" },
      { path: "matchedAuthor.author", select: "name slug bio imageUrl" },
      {
        path: "recommendations",
        select: "title slug coverUrl author",
        populate: { path: "author", select: "name slug imageUrl" },
      },
    ]);
  }

  static async getMonthlyReport(userId, monthParam) {
    const month = monthParam || this.#currentMonth();
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
      throw new AppError("Month must be in YYYY-MM format", 400);
    }
    const isCurrentMonth = month === this.#currentMonth();

    const existing = await MonthlyReport.findOne({ user: userId, month });
    if (existing && existing.status === "complete") {
      return this.#populateReport(existing);
    }

    const { start, end } = this.#monthRange(month);
    const matchStage = {
      user: new mongoose.Types.ObjectId(userId),
      date: mongoose.trusted({ $gte: start, $lt: end }),
    };

    const statsRows = await ReadingHistory.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: null,
          pagesRead: { $sum: "$pagesRead" },
          minutes: { $sum: "$minutes" },
        },
      },
    ]);
    const startedRows = await ReadingHistory.aggregate([
      { $match: matchStage },
      { $group: { _id: "$book" } },
    ]);
    const finishedProgress = await ReadingProgress.find({
      user: userId,
      isFinished: true,
    }).select("lastReadAt");
    const booksFinished = finishedProgress.filter(
      (progress) => progress.lastReadAt >= start && progress.lastReadAt < end,
    ).length;

    const stats = {
      pagesRead: statsRows[0]?.pagesRead || 0,
      minutes: statsRows[0]?.minutes || 0,
      booksStarted: startedRows.length,
      booksFinished,
    };

    if (stats.pagesRead < MIN_PAGES) {
      if (!isCurrentMonth) {
        throw new AppError("Read more this month to unlock your report", 400);
      }
      return {
        month,
        status: "in progress",
        message: "Read more this month to unlock your report",
        stats,
        topCategories: [],
        matchedAuthor: null,
        readerTitle: null,
        recommendations: [],
      };
    }

    const categoryCounts = await this.#tasteCounts(
      userId,
      start,
      end,
      "$bookDoc.categories",
      "$bookDoc.categories",
      "cat",
    );
    const subjectCounts = await this.#tasteCounts(
      userId,
      start,
      end,
      "$bookDoc.subjects",
      "$bookDoc.subjects",
      "subj",
    );
    const userVector = new Map([...categoryCounts, ...subjectCounts]);

    const sortedCategories = [...categoryCounts.entries()]
      .map(([key, weight]) => ({ category: key.slice(4), weight }))
      .sort((a, b) => b.weight - a.weight);
    const totalCategoryWeight = sortedCategories.reduce(
      (sum, entry) => sum + entry.weight,
      0,
    );
    const topCategories = sortedCategories.slice(0, 3).map((entry) => ({
      category: entry.category,
      weight: totalCategoryWeight
        ? Number((entry.weight / totalCategoryWeight).toFixed(4))
        : entry.weight,
    }));

    let readerTitle = "The Curious Reader";
    if (topCategories.length > 0) {
      const topCategory = await Category.findById(
        topCategories[0].category,
      ).select("name slug");
      const key = (topCategory?.slug || topCategory?.name || "").toLowerCase();
      readerTitle = readerTitles[key] || "The Curious Reader";
    }

    const { vectors: authorVectors, authorBookCounts } =
      await this.#buildAuthorVectors();
    let bestMatch = { author: null, similarity: 0, bookCount: 0 };
    authorVectors.forEach((vector, authorId) => {
      const bookCount = authorBookCounts.get(authorId) ?? 0;
      const similarity = this.#cosineSimilarity(userVector, vector);
      if (
        similarity > bestMatch.similarity ||
        (similarity === bestMatch.similarity && bookCount > bestMatch.bookCount)
      ) {
        bestMatch = { author: authorId, similarity, bookCount };
      }
    });

    const startedBookIds = await ReadingProgress.distinct("book", {
      user: userId,
    });
    const recommendationIds = [];
    const seen = new Set(startedBookIds.map((id) => id.toString()));
    const pushBooks = (books) => {
      books.forEach((book) => {
        const bookId = book._id.toString();
        if (
          !seen.has(bookId) &&
          recommendationIds.length < MAX_RECOMMENDATIONS
        ) {
          seen.add(bookId);
          recommendationIds.push(book._id);
        }
      });
    };

    if (bestMatch.author) {
      const authorBooks = await Book.find({
        author: bestMatch.author,
        totalPages: mongoose.trusted({ $gt: 0 }),
      })
        .sort("-readsCount -viewsCount")
        .limit(MAX_RECOMMENDATIONS)
        .select("_id");
      pushBooks(authorBooks);
    }
    if (
      recommendationIds.length < MAX_RECOMMENDATIONS &&
      topCategories.length > 0
    ) {
      const categoryBooks = await Book.find({
        categories: mongoose.trusted({
          $in: topCategories.map((entry) => entry.category),
        }),
        totalPages: mongoose.trusted({ $gt: 0 }),
      })
        .sort("-readsCount -viewsCount")
        .limit(MAX_RECOMMENDATIONS)
        .select("_id");
      pushBooks(categoryBooks);
    }

    const report = await MonthlyReport.findOneAndUpdate(
      { user: userId, month },
      {
        user: userId,
        month,
        status: isCurrentMonth ? "in-progress" : "complete",
        stats,
        topCategories,
        matchedAuthor: bestMatch.author
          ? {
              author: bestMatch.author,
              similarity: Number(bestMatch.similarity.toFixed(4)),
            }
          : null,
        readerTitle,
        recommendations: recommendationIds,
      },
      {
        upsert: true,
        returnDocument: "after",
        runValidators: true,
        setDefaultsOnInsert: true,
      },
    );

    return this.#populateReport(report);
  }
}

module.exports = ReportsService;
