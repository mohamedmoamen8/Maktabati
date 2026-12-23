const http = require("http");

const TEST_EMAIL = "admintest_1797586224625@example.com";
const PASSWORD = "Password123";
let adminToken = null;
let bookId = null;

function request(options, body) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let data = "";
      res.on("data", (c) => (data += c));
      res.on("end", () => resolve({ status: res.statusCode, body: data, headers: res.headers }));
    });
    req.on("error", reject);
    if (body) req.write(body);
    req.end();
  });
}

function json(path, method, body, token) {
  const opts = {
    hostname: "localhost",
    port: 3000,
    path,
    method,
    headers: { "Content-Type": "application/json" },
  };
  if (token) opts.headers.Authorization = `Bearer ${token}`;
  return request(opts, body ? JSON.stringify(body) : null);
}

// Minimal valid 1x1 JPEG (base64 decoded)
const minimalJpeg = Buffer.from(
  "/9j/4AAQSkZJRgABAQAAAQABAAD/4QBoRXhpZgAATU0AKgAAAAgABgESAAMAAAABAAEAAAEaAAUAAAABAAAASgEbAAUAAAABAAAAUgEoAAMAAAABAAIAAIdpAAQAAAABAAAAJgAAAAAAA6ABAAMAAAABAAEAAKACAAQAAAABAAAAKKADAAQAAAABAAAAKAAAAA",
  "base64",
);

async function main() {
  // Login
  console.log("=== 1. LOGIN ===");
  const login = await json("/api/v1/auth/login", "POST", { email: TEST_EMAIL, password: PASSWORD });
  console.log("Login status:", login.status);
  const loginBody = JSON.parse(login.body || "{}");
  console.log("Login role:", loginBody.data?.role);
  adminToken = loginBody.token;

  // POST /books with minimal valid JPEG cover
  console.log("\n=== 2. POST /books (multipart cover) ===");
  const boundary = "----WebKitFormBoundary";
  const multipart = [
    `--${boundary}`,
    `Content-Disposition: form-data; name="title"\r\n`,
    "Admin Test Book",
    `--${boundary}`,
    `Content-Disposition: form-data; name="author"\r\n`,
    "Test Author",
    `--${boundary}`,
    `Content-Disposition: form-data; name="language"\r\n`,
    "en",
    `--${boundary}`,
    `Content-Disposition: form-data; name="categories"\r\n`,
    "64a1b2c3d4e5f6a7b8c9d0e1",
    `--${boundary}`,
    `Content-Disposition: form-data; name="image"; filename="cover.jpg"\r\n`,
    "Content-Type: image/jpeg\r\n\r\n",
    minimalJpeg.toString("binary"),
    `--${boundary}--\r\n`,
  ].join("\r\n");

  const postResult = await request({
    hostname: "localhost",
    port: 3000,
    path: "/api/v1/books",
    method: "POST",
    headers: {
      Authorization: `Bearer ${adminToken}`,
      "Content-Type": `multipart/form-data; boundary=${boundary}`,
      "Content-Length": Buffer.byteLength(multipart),
    },
  }, multipart);
  console.log("POST /books status:", postResult.status);
  console.log("POST /books body:", postResult.body.substring(0, 600));
  try {
    const postBody = JSON.parse(postResult.body);
    bookId = postBody.data?._id;
    console.log("Book ID:", bookId);
  } catch (e) {
    console.log("Could not parse book ID:", e.message);
  }

  // PATCH /books/:id
  if (bookId) {
    console.log("\n=== 3. PATCH /books/:id ===");
    const patchResult = await json(`/api/v1/books/${bookId}`, "PATCH", { title: "Updated Admin Book" }, adminToken);
    console.log("PATCH /books/:id status:", patchResult.status);
    console.log("PATCH /books/:id body:", patchResult.body.substring(0, 600));
  }

  // POST /books/:id/content (text)
  if (bookId) {
    console.log("\n=== 4. POST /books/:id/content (text) ===");
    const contentResult = await json(`/api/v1/books/${bookId}/content`, "POST", { text: "This is test content for page 1. " }, adminToken);
    console.log("POST /books/:id/content status:", contentResult.status);
    console.log("POST /books/:id/content body:", contentResult.body.substring(0, 600));
  }

  // DELETE /books/:id
  if (bookId) {
    console.log("\n=== 5. DELETE /books/:id ===");
    const deleteResult = await json(`/api/v1/books/${bookId}`, "DELETE", null, adminToken);
    console.log("DELETE /books/:id status:", deleteResult.status);
    console.log("DELETE /books/:id body:", deleteResult.body.substring(0, 600));
  }
}

main().catch((err) => {
  console.error("Error:", err.message);
  process.exit(1);
});
