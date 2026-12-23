const mongoose = require("mongoose");
const gutendexService = require("../book/gutendex.service");
const Book = require("../book/book.model");
const User = require("../user/user.model");
const Page = require("../page/page.model");
const ReadingHistory = require("../readingHistory/readingHistory.model");

exports.importGutendex = async (req, res) => {
  const { gutendexId } = req.body;
  const result = await gutendexService.importGutendexBook(gutendexId);
  if (result.skipped) {
    return res.status(200).json({
      success: true,
      message: "Book already imported",
      externalId: result.externalId,
    });
  }
  return res.status(201).json({ success: true, data: result.book });
};

exports.searchGutendex = async (req, res) => {
  const results = await gutendexService.searchGutendex(req.query.q);
  res
    .status(200)
    .json({ success: true, results: results.length, data: results });
};

exports.getStats = async (req, res) => {
  const [books, users, pages, totalViews, mostRead, totalReads] =
    await Promise.all([
      Book.countDocuments({ totalPages: mongoose.trusted({ $gt: 0 }) }),
      User.countDocuments({}),
      Page.countDocuments({}),
      Book.aggregate([
        { $group: { _id: null, total: { $sum: "$viewsCount" } } },
      ]),
      Book.find({ totalPages: mongoose.trusted({ $gt: 0 }) })
        .sort("-readsCount")
        .limit(5)
        .select("title readsCount coverUrl"),
      ReadingHistory.aggregate([
        { $group: { _id: null, total: { $sum: "$pagesRead" } } },
      ]),
    ]);
  res.status(200).json({
    success: true,
    data: {
      books,
      users,
      pages,
      totalViews: totalViews[0]?.total ?? 0,
      totalReads: totalReads[0]?.total ?? 0,
      mostRead: mostRead.map((b) => ({
        id: b._id,
        title: b.title,
        reads: b.readsCount,
        coverUrl: b.coverUrl,
      })),
    },
  });
};
