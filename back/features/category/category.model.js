const mongoose = require("mongoose");
const slugify = require("slugify");

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Category name is required"],
      unique: true,
      trim: true,
    },
    slug: {
      type: String,
      unique: true,
    },
  },
  { timestamps: true },
);

categorySchema.pre("save", function () {
  if (this.isModified("name")) {
    this.slug = slugify(this.name, { lower: true, strict: true });
  }
});

categorySchema.pre("findOneAndUpdate", function () {
  const update = this.getUpdate();
  const name = update?.name ?? update?.$set?.name;
  if (name) this.set("slug", slugify(name, { lower: true, strict: true }));
});

const Category = mongoose.model("Category", categorySchema);

module.exports = Category;
