const mongoose = require("mongoose");
const Author = require("../features/author/author.model");
const Category = require("../features/category/category.model");
const Book = require("../features/book/book.model");
const http = require("http");

const TEST_EMAIL = "admintest_1797586224625@example.com";
const PASSWORD = "Password123";
let adminToken = null;
let bookId = null;

function json(path, method, body, token) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  return new Promise((resolve, reject) => {
    const req = http.request({ hostname: "localhost", port: 3000, path, method, headers }, (res) => {
      let data = "";
      res.on("data", (c) => (data += c));
      res.on("end", () => resolve({ status: res.statusCode, body: data, headers: res.headers }));
    });
    req.on("error", reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function main() {
  const testUri = process.env.MONGO_URI_TEST || "mongodb+srv://mohamedmoamen272_db_user:fDMBMNoGD0TcfwHc@cluster0.ig1ncya.mongodb.net/maktabati_test";
  await mongoose.connect(testUri);
  console.log("Connected to test DB");

  // Create or find Author
  let author = await Author.findOne({ name: "Test Author" });
  if (!author) author = await Author.create({ name: "Test Author " + Date.now() });
  console.log("Author:", author._id);

  // Create or find Category
  let category = await Category.findOne({ name: "Test Category" });
  if (!category) category = await Category.create({ name: "Test Category " + Date.now() });
  console.log("Category:", category._id);

  // Create Book
  const book = await Book.create({
    title: "Test Book " + Date.now(),
    author: author._id,
    language: "en",
    categories: [category._id],
    totalPages: 0,
  });
  bookId = book._id;
  console.log("Created book:", bookId, book.title);

  // Login
  console.log("\n=== LOGIN ===");
  const login = await json("/api/v1/auth/login", "POST", { email: TEST_EMAIL, password: PASSWORD });
  console.log("Login status:", login.status);
  const loginBody = JSON.parse(login.body || "{}");
  console.log("Login role:", loginBody.data?.role);
  adminToken = loginBody.token;

  // PATCH /books/:id
  console.log("\n=== PATCH /books/:id ===");
  const patchResult = await json(`/api/v1/books/${bookId}`, "PATCH", { title: "Updated Admin Book" }, adminToken);
  console.log("PATCH status:", patchResult.status);
  console.log("PATCH body:", patchResult.body.substring(0, 600));

  // POST /books/:id/content (text)
  console.log("\n=== POST /books/:id/content (text) ===");
  const contentResult = await json(`/api/v1/books/${bookId}/content`, "POST", { text: "This is test content for page 1. " }, adminToken);
  console.log("POST /content status:", contentResult.status);
  console.log("POST /content body:", contentResult.body.substring(0, 600));

  // DELETE /books/:id
  console.log("\n=== DELETE /books/:id ===");
  const deleteResult = await json(`/api/v1/books/${bookId}`, "DELETE", null, adminToken);
  console.log("DELETE status:", deleteResult.status);
  console.log("DELETE body:", deleteResult.body.substring(0, 600));

  await mongoose.disconnect();
  console.log("\nDone.");
}

main().catch((err) => {
  console.error("Error:", err.message);
  process.exit(1);
});
