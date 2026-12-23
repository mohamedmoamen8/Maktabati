const mongoose = require("mongoose");

const pageSchema = new mongoose.Schema(
  {
    book: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Book",
      required: [true, "Page book is required"],
    },
    pageNumber: {
      type: Number,
      required: [true, "Page number is required"],
      min: 1,
    },
    content: {
      type: String,
      required: [true, "Page content is required"],
    },
  },
  { timestamps: true },
);

pageSchema.index({ book: 1, pageNumber: 1 }, { unique: true });

const Page = mongoose.model("Page", pageSchema);

module.exports = Page;
