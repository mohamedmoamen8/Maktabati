const mongoose = require("mongoose");
const CategoryService = require("./features/category/category.service");
const BookService = require("./features/book/book.service");
const RecommendationService = require("./features/recommendation/recommendation.service");

mongoose.set("sanitizeFilter", true);

async function main() {
  const testUri = process.env.MONGO_URI_TEST;
  if (!testUri) {
    console.error(
      "MONGO_URI_TEST is not set. Aborting (never run against dev).",
    );
    process.exitCode = 1;
    return;
  }
  await mongoose.connect(testUri);
  console.log(`Database: ${mongoose.connection.name} (TEST)`);

  // 1) GET /categories equivalent
  const cats = await CategoryService.getAllCategories({});
  console.log(
    `GET /categories: success=true results=${cats.categories.length} total=${cats.total} page=${cats.page}`,
  );

  // 2) GET /books?category= equivalent (use first category id if any)
  let booksResult;
  if (cats.categories.length > 0) {
    booksResult = await BookService.getAllBooks({
      category: cats.categories[0]._id.toString(),
    });
  } else {
    booksResult = await BookService.getAllBooks({});
  }
  console.log(
    `GET /books?category=: success=true results=${booksResult.books.length} total=${booksResult.total} page=${booksResult.page}`,
  );

  // 3) GET /me/recommendations equivalent (needs a userId; use any existing user)
  const User = require("./features/user/user.model");
  const user = await User.findOne().select("_id").lean();
  if (user) {
    const recs = await RecommendationService.getRecommendations(user._id, 10);
    console.log(`GET /me/recommendations: success=true dataLen=${recs.length}`);
  } else {
    console.log("GET /me/recommendations: skipped (no users in TEST db)");
  }

  await mongoose.disconnect();
}

main().catch((error) => {
  console.error("Test failed:", error.message);
  process.exitCode = 1;
});
