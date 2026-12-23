const mongoose = require("mongoose");
const connectDB = require("../config/connectDB");
const Book = require("../features/book/book.model");
const Category = require("../features/category/category.model");
const ReadingProgress = require("../features/readingProgress/readingProgress.model");
const User = require("../features/user/user.model");

const FIXED_CATEGORIES = [
  "Fiction",
  "Adventure",
  "Romance",
  "Mystery",
  "History",
  "Philosophy",
  "Science",
  "Poetry",
  "Children",
  "Travel",
  "Other",
];

const CATEGORY_KEYWORDS = {
  Fiction: [
    "fiction",
    "novel",
    "story",
    "stories",
    "tale",
    "tales",
    "literary",
  ],
  Adventure: ["adventure"],
  Romance: ["romance", "love"],
  Mystery: ["mystery", "detective", "crime", "murder"],
  History: ["history", "historical"],
  Philosophy: ["philosophy"],
  Science: ["science"],
  Poetry: ["poetry", "poem"],
  Children: ["children", "juvenile", "kids"],
  Travel: ["travel"],
};

function mapSubjectsToCategories(subjects = []) {
  const hits = new Set();
  const all = subjects.map((s) => String(s).toLowerCase());
  for (const category of Object.keys(CATEGORY_KEYWORDS)) {
    for (const keyword of CATEGORY_KEYWORDS[category]) {
      if (all.some((s) => s.includes(keyword))) {
        hits.add(category);
        break;
      }
    }
  }
  if (hits.size === 0) hits.add("Other");
  return [...hits];
}

async function main() {
  const apply = process.argv.includes("--apply");
  await connectDB();
  console.log(`Database: ${mongoose.connection.name}`);
  console.log(`Mode: ${apply ? "APPLY" : "DRY-RUN"}`);

  const books = await Book.find({}, "_id title subjects categories").lean();
  const categoryMap = {};
  if (apply) {
    for (const name of FIXED_CATEGORIES) {
      let cat = await Category.findOne({ name });
      if (!cat) cat = await Category.create({ name });
      categoryMap[name] = cat._id;
    }
  } else {
    const existing = await Category.find({
      name: mongoose.trusted({ $in: FIXED_CATEGORIES }),
    });
    for (const cat of existing) categoryMap[cat.name] = cat._id;
  }

  let mappedCount = 0;
  const targetCategoryIds = new Set();
  const mappedNames = new Set();
  for (const book of books) {
    const names = mapSubjectsToCategories(book.subjects || []);
    names.forEach((n) => mappedNames.add(n));
    const ids = names.map((n) => categoryMap[n]).filter(Boolean);
    ids.forEach((id) => targetCategoryIds.add(id));
    if (apply) {
      await Book.updateOne({ _id: book._id }, { $set: { categories: ids } });
      mappedCount += 1;
    }
    console.log(`${book.title} -> ${names.join(", ")}`);
  }

  console.log(`\nMapped ${mappedCount}/${books.length} books.`);
  console.log(
    `Distinct categories referenced after mapping: ${mappedNames.size}`,
  );
  console.log(
    `Categories that would retain at least one book: ${targetCategoryIds.size}`,
  );

  if (apply) {
    const toDelete = await Category.find({
      _id: mongoose.trusted({ $nin: [...targetCategoryIds] }),
      name: mongoose.trusted({ $nin: FIXED_CATEGORIES }),
    })
      .select("_id")
      .lean();
    const deletedIds = toDelete.map((cat) => cat._id);
    const result = await Category.deleteMany({
      _id: mongoose.trusted({ $in: deletedIds }),
    });
    console.log(`Removed ${result.deletedCount} categories without books.`);
    if (deletedIds.length > 0) {
      const userResult = await User.updateMany(
        {},
        {
          $pull: { favoriteCategories: mongoose.trusted({ $in: deletedIds }) },
        },
      );
      console.log(
        `Removed deleted category ids from ${userResult.modifiedCount} user(s)' favoriteCategories.`,
      );
    }
  }

  await mongoose.disconnect();
}

main()
  .catch((error) => {
    console.error("Recategorize failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
