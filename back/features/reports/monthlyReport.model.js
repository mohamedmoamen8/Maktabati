const mongoose = require("mongoose");

const monthlyReportSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    month: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ["in-progress", "complete"],
      default: "complete",
    },
    stats: {
      pagesRead: { type: Number, default: 0 },
      minutes: { type: Number, default: 0 },
      booksStarted: { type: Number, default: 0 },
      booksFinished: { type: Number, default: 0 },
    },
    topCategories: [
      {
        category: { type: mongoose.Schema.Types.ObjectId, ref: "Category" },
        weight: { type: Number, default: 0 },
      },
    ],
    matchedAuthor: {
      author: { type: mongoose.Schema.Types.ObjectId, ref: "Author" },
      similarity: { type: Number, default: 0 },
    },
    readerTitle: {
      type: String,
    },
    recommendations: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Book",
      },
    ],
  },
  { timestamps: true },
);

monthlyReportSchema.index({ user: 1, month: 1 }, { unique: true });

const MonthlyReport = mongoose.model("MonthlyReport", monthlyReportSchema);

module.exports = MonthlyReport;
