const mongoose = require("mongoose");

const readingHistorySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "History user is required"],
    },
    book: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Book",
      required: [true, "History book is required"],
    },
    pagesRead: {
      type: Number,
      required: [true, "Pages read is required"],
      min: 0,
      default: 0,
    },
    minutes: {
      type: Number,
      min: 0,
      default: 0,
    },
    date: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true },
);

readingHistorySchema.index({ user: 1, date: -1 });

const ReadingHistory = mongoose.model("ReadingHistory", readingHistorySchema);

module.exports = ReadingHistory;
