const mongoose = require("mongoose");
const slugify = require("slugify");

const authorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Author name is required"],
      unique: true,
      trim: true,
    },
    slug: {
      type: String,
      unique: true,
    },
    bio: {
      type: String,
      trim: true,
    },
    imageUrl: {
      type: String,
    },
  },
  { timestamps: true },
);

authorSchema.pre("save", function () {
  if (this.isModified("name")) {
    this.slug = slugify(this.name, { lower: true, strict: true });
  }
});

authorSchema.pre("findOneAndUpdate", function () {
  const update = this.getUpdate();
  const name = update?.name ?? update?.$set?.name;
  if (name) this.set("slug", slugify(name, { lower: true, strict: true }));
});

const Author = mongoose.model("Author", authorSchema);

module.exports = Author;
