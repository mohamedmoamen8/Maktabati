const mongoose = require("mongoose");

const User = require("../features/user/user.model");
const Book = require("../features/book/book.model");
const Page = require("../features/page/page.model");
const Author = require("../features/author/author.model");
const Category = require("../features/category/category.model");
const BookService = require("../features/book/book.service");
const adminCtrl = require("../features/admin/admin.controller");

const PASSWORD = "Password123";
let failures = 0;

function check(name, actual, expected) {
  const pass = actual === expected;
  if (!pass) failures += 1;
  console.log(
    `${pass ? "PASS" : "FAIL"} ${name}: expected ${expected}, got ${actual}`,
  );
}

function fakeRes() {
  const state = { code: null, body: null };
  return {
    status(code) {
      state.code = code;
      return this;
    },
    json(body) {
      state.body = body;
      return this;
    },
    end() {
      return this;
    },
    get code() {
      return state.code;
    },
    get body() {
      return state.body;
    },
  };
}

async function main() {
  const testUri =
    process.env.MONGO_URI_TEST ||
    "mongodb+srv://mohamedmoamen272_db_user:fDMBMNoGD0TcfwHc@cluster0.ig1ncya.mongodb.net/maktabati_test";
  await mongoose.connect(testUri);
  console.log("Connected to test DB");

  const stamp = Date.now();
  const author = await Author.create({ name: "Filter Author " + stamp });
  const category = await Category.create({ name: "Filter Category " + stamp });
  const admin = await User.create({
    name: "Filter Admin",
    email: `filteradmin_${stamp}@example.com`,
    password: PASSWORD,
    role: "admin",
  });
  const visitor = await User.create({
    name: "Filter Visitor",
    email: `filteruser_${stamp}@example.com`,
    password: PASSWORD,
  });

  const searchSeed = stamp + " Filter Book";
  const withContentAr = await Book.create({
    title: searchSeed + " AR Content",
    author: author._id,
    language: "ar",
    categories: [category._id],
    totalPages: 12,
  });
  const withContentEn = await Book.create({
    title: searchSeed + " EN Content",
    author: author._id,
    language: "en",
    categories: [category._id],
    totalPages: 8,
  });
  const withoutContentAr = await Book.create({
    title: searchSeed + " AR Empty",
    author: author._id,
    language: "ar",
    categories: [category._id],
    totalPages: 0,
  });
  await Page.create({ book: withContentAr._id, pageNumber: 1, content: "نص" });

  const created = {
    books: [withContentAr, withContentEn, withoutContentAr],
    author,
    category,
    users: [admin, visitor],
  };

  try {
    const adminList = await BookService.getAllBooks(
      {
        includeEmpty: "true",
        sort: "newest",
        limit: "100",
        search: searchSeed,
      },
      { role: "admin" },
    );
    check("admin sees all seeded books", adminList.total, 3);

    const missing = await BookService.getAllBooks(
      {
        includeEmpty: "true",
        content: "missing",
        limit: "100",
        search: searchSeed,
      },
      { role: "admin" },
    );
    check("content=missing returns only no-content books", missing.total, 1);
    check(
      "content=missing returns the empty book",
      missing.books[0]._id.toString(),
      withoutContentAr._id.toString(),
    );

    const arabic = await BookService.getAllBooks(
      {
        includeEmpty: "true",
        language: "ar",
        limit: "100",
        search: searchSeed,
      },
      { role: "admin" },
    );
    check("language=ar returns only arabic books", arabic.total, 2);

    const arabicMissing = await BookService.getAllBooks(
      {
        includeEmpty: "true",
        language: "ar",
        content: "missing",
        limit: "100",
        search: searchSeed,
      },
      { role: "admin" },
    );
    check(
      "language=ar + content=missing narrows to one book",
      arabicMissing.total,
      1,
    );

    const categoryFiltered = await BookService.getAllBooks(
      {
        includeEmpty: "true",
        category: String(category._id),
        language: "en",
        limit: "100",
      },
      { role: "admin" },
    );
    check(
      "category + language filter returns the english book",
      categoryFiltered.total,
      1,
    );

    const userList = await BookService.getAllBooks(
      { limit: "100", search: searchSeed },
      visitor,
    );
    check("regular user only sees books with content", userList.total, 2);

    const res = fakeRes();
    await adminCtrl.getStats({}, res);
    check("stats endpoint responds 200", res.code, 200);
    check(
      "stats payload has books count",
      typeof res.body.data.books,
      "number",
    );
    check(
      "stats payload has mostRead list",
      Array.isArray(res.body.data.mostRead),
      true,
    );
  } finally {
    await Page.deleteMany({ book: { $in: created.books.map((b) => b._id) } });
    await Book.deleteMany({ _id: { $in: created.books.map((b) => b._id) } });
    await Author.deleteOne({ _id: created.author._id });
    await Category.deleteOne({ _id: created.category._id });
    await User.deleteMany({ _id: { $in: created.users.map((u) => u._id) } });
    await mongoose.disconnect();
  }

  if (failures > 0) {
    console.error(`${failures} check(s) failed`);
    process.exitCode = 1;
  } else {
    console.log("All admin filter/stats checks passed");
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
