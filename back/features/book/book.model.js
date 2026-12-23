const mongoose = require("mongoose");
const slugify = require("slugify");

const bookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Book title is required"],
      trim: true,
    },
    slug: {
      type: String,
      unique: true,
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Author",
      required: [true, "Book author is required"],
    },
    subjects: [
      {
        type: String,
        trim: true,
      },
    ],
    description: {
      type: String,
      trim: true,
    },
    language: {
      type: String,
      trim: true,
    },
    categories: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Category",
      },
    ],
    coverUrl: {
      type: String,
    },
    backgroundUrl: {
      type: String,
    },
    themeColor: {
      type: String,
    },
    totalPages: {
      type: Number,
      default: 0,
      min: 0,
    },
    source: {
      provider: {
        type: String,
        trim: true,
      },
      externalId: {
        type: String,
        trim: true,
      },
    },
    viewsCount: {
      type: Number,
      default: 0,
      min: 0,
      index: true,
    },
    readsCount: {
      type: Number,
      default: 0,
      min: 0,
      index: true,
    },
  },
  { timestamps: true },
);

bookSchema.index(
  { "source.provider": 1, "source.externalId": 1 },
  { unique: true, sparse: true },
);

bookSchema.pre("save", function () {
  if (this.isModified("title")) {
    this.slug = slugify(this.title, { lower: true, strict: true });
  }
});

bookSchema.pre("findOneAndUpdate", function () {
  const update = this.getUpdate();
  const title = update?.title ?? update?.$set?.title;
  if (title) this.set("slug", slugify(title, { lower: true, strict: true }));
});

const Book = mongoose.model("Book", bookSchema);

module.exports = Book;
