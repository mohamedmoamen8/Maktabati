const mongoose = require("mongoose");
const User = require("../features/user/user.model");
const Book = require("../features/book/book.model");
const Author = require("../features/author/author.model");
const Category = require("../features/category/category.model");
const http = require("http");

const TEST_EMAIL = "testuser_" + Date.now() + "@example.com";
const ADMIN_EMAIL = "testadmin_" + Date.now() + "@example.com";
const PASSWORD = "Password123";

function json(path, method, body, token) {
  return new Promise((resolve, reject) => {
    const opts = {
      hostname: "localhost",
      port: 3000,
      path,
      method,
      headers: { "Content-Type": "application/json" },
    };
    if (token) opts.headers.Authorization = `Bearer ${token}`;
    const req = http.request(opts, (res) => {
      let data = "";
      res.on("data", (c) => (data += c));
      res.on("end", () => resolve({ status: res.statusCode, body: data }));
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

  // Create author and category
  const author = await Author.create({ name: "Test Author " + Date.now() });
  const category = await Category.create({ name: "Test Category " + Date.now() });
  console.log("Created author:", author._id);
  console.log("Created category:", category._id);

  // Create books
  const timestamp = Date.now();
  // Book with content (totalPages > 0)
  const bookWithContent = await Book.create({
    title: "Book With Content " + timestamp,
    author: author._id,
    language: "en",
    categories: [category._id],
    totalPages: 10,
  });
  console.log("Created book with content:", bookWithContent._id, bookWithContent.title, "pages:", bookWithContent.totalPages);

  // Book without content (totalPages = 0)
  const bookWithoutContent = await Book.create({
    title: "Book Without Content " + timestamp,
    author: author._id,
    language: "en",
    categories: [category._id],
    totalPages: 0,
  });
  console.log("Created book without content:", bookWithoutContent._id, bookWithoutContent.title, "pages:", bookWithoutContent.totalPages);

  // Create regular user
  console.log("\n=== 1. Signup regular user ===");
  const signupUser = await json("/api/v1/auth/signup", "POST", { name: "Test User", email: TEST_EMAIL, password: PASSWORD });
  console.log("Signup:", signupUser.status);
  const signupUserBody = JSON.parse(signupUser.body || "{}");
  console.log("User ID:", signupUserBody.data?._id);

  // Create admin user
  console.log("\n=== 2. Signup admin user ===");
  const signupAdmin = await json("/api/v1/auth/signup", "POST", { name: "Test Admin", email: ADMIN_EMAIL, password: PASSWORD });
  console.log("Signup:", signupAdmin.status);
  const signupAdminBody = JSON.parse(signupAdmin.body || "{}");
  const adminUserId = signupAdminBody.data?._id;
  console.log("Admin User ID:", adminUserId);

  // Promote admin in DB
  await User.findByIdAndUpdate(adminUserId, { role: "admin" });
  console.log("Promoted admin in DB");

  // Login regular user
  console.log("\n=== 3. Login regular user ===");
  const loginUser = await json("/api/v1/auth/login", "POST", { email: TEST_EMAIL, password: PASSWORD });
  console.log("Login:", loginUser.status);
  const loginUserBody = JSON.parse(loginUser.body || "{}");
  const userToken = loginUserBody.token;

  // Login admin
  console.log("\n=== 4. Login admin ===");
  const loginAdmin = await json("/api/v1/auth/login", "POST", { email: ADMIN_EMAIL, password: PASSWORD });
  console.log("Login:", loginAdmin.status);
  const loginAdminBody = JSON.parse(loginAdmin.body || "{}");
  const adminToken = loginAdminBody.token;
  console.log("Admin role:", loginAdminBody.data?.role);

  // Test 1: Regular user GET /books (should NOT see empty books)
  console.log("\n=== 5. GET /books as regular user (should NOT see empty books) ===");
  const booksUser = await json("/api/v1/books", "GET", null, userToken);
  console.log("Status:", booksUser.status);
  const booksUserBody = JSON.parse(booksUser.body || "{}");
  console.log("Total:", booksUserBody.total);
  console.log("Results:", booksUserBody.results);
  console.log("Books:", booksUserBody.data.map(b => ({ title: b.title, totalPages: b.totalPages })));

  // Test 2: Regular user GET /books?includeEmpty=true (should be IGNORED, still no empty books)
  console.log("\n=== 6. GET /books?includeEmpty=true as regular user (should be IGNORED) ===");
  const booksUserInc = await json("/api/v1/books?includeEmpty=true", "GET", null, userToken);
  console.log("Status:", booksUserInc.status);
  const booksUserIncBody = JSON.parse(booksUserInc.body || "{}");
  console.log("Total:", booksUserIncBody.total);
  console.log("Results:", booksUserIncBody.results);
  console.log("Books:", booksUserIncBody.data.map(b => ({ title: b.title, totalPages: b.totalPages })));

  // Test 3: Admin GET /books (should NOT see empty books by default)
  console.log("\n=== 7. GET /books as admin (should NOT see empty books by default) ===");
  const booksAdmin = await json("/api/v1/books", "GET", null, adminToken);
  console.log("Status:", booksAdmin.status);
  const booksAdminBody = JSON.parse(booksAdmin.body || "{}");
  console.log("Total:", booksAdminBody.total);
  console.log("Results:", booksAdminBody.results);
  console.log("Books:", booksAdminBody.data.map(b => ({ title: b.title, totalPages: b.totalPages })));

  // Test 4: Admin GET /books?includeEmpty=true (should see empty books)
  console.log("\n=== 8. GET /books?includeEmpty=true as admin (should see empty books) ===");
  const booksAdminInc = await json("/api/v1/books?includeEmpty=true", "GET", null, adminToken);
  console.log("Status:", booksAdminInc.status);
  const booksAdminIncBody = JSON.parse(booksAdminInc.body || "{}");
  console.log("Total:", booksAdminIncBody.total);
  console.log("Results:", booksAdminIncBody.results);
  console.log("Books:", booksAdminIncBody.data.map(b => ({ title: b.title, totalPages: b.totalPages })));

  await mongoose.disconnect();
  console.log("\nDone.");
}

main().catch((err) => {
  console.error("Error:", err.message);
  process.exit(1);
});
