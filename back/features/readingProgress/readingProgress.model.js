const mongoose = require("mongoose");

const readingProgressSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Progress user is required"],
    },
    book: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Book",
      required: [true, "Progress book is required"],
    },
    lastPage: {
      type: Number,
      required: [true, "Last page is required"],
      min: 1,
      default: 1,
    },
    isFinished: {
      type: Boolean,
      default: false,
    },
    lastReadAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true },
);

readingProgressSchema.index({ user: 1, book: 1 }, { unique: true });

const ReadingProgress = mongoose.model(
  "ReadingProgress",
  readingProgressSchema,
);

module.exports = ReadingProgress;
