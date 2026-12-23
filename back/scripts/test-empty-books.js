const http = require("http");

const TEST_EMAIL = "testadmin_" + Date.now() + "@example.com";
const PASSWORD = "Password123";

function json(path, method, body, token) {
  return new Promise((resolve, reject) => {
    const opts = {
      hostname: "localhost",
      port: 3001,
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
  console.log("=== 1. Signup admin ===");
  const signup = await json("/api/v1/auth/signup", "POST", { name: "Test Admin", email: TEST_EMAIL, password: PASSWORD });
  console.log("Signup:", signup.status, signup.body.substring(0, 200));

  console.log("\n=== 2. Promote to admin ===");
  // We need to promote the user directly in DB
  // For now, let's just test as regular user first
  console.log("Need to promote manually. Testing regular user first...");

  console.log("\n=== 3. Login ===");
  const login = await json("/api/v1/auth/login", "POST", { email: TEST_EMAIL, password: PASSWORD });
  console.log("Login:", login.status);
  const loginBody = JSON.parse(login.body || "{}");
  const token = loginBody.token;
  console.log("Token:", token ? token.substring(0, 30) + "..." : "none");

  console.log("\n=== 4. GET /books as regular user (should NOT see empty books) ===");
  const booksUser = await json("/api/v1/books", "GET", null, token);
  console.log("Status:", booksUser.status);
  const booksUserBody = JSON.parse(booksUser.body || "{}");
  console.log("Total:", booksUserBody.total);
  console.log("Results:", booksUserBody.results);
  console.log("Books:", booksUserBody.data.map(b => ({ title: b.title, totalPages: b.totalPages })));

  console.log("\n=== 5. GET /books?includeEmpty=true as regular user (should be IGNORED, still no empty books) ===");
  const booksUserInc = await json("/api/v1/books?includeEmpty=true", "GET", null, token);
  console.log("Status:", booksUserInc.status);
  const booksUserIncBody = JSON.parse(booksUserInc.body || "{}");
  console.log("Total:", booksUserIncBody.total);
  console.log("Results:", booksUserIncBody.results);
  console.log("Books:", booksUserIncBody.data.map(b => ({ title: b.title, totalPages: b.totalPages })));

  console.log("\n=== Done ===");
}

main().catch((err) => {
  console.error("Error:", err.message);
  process.exit(1);
});
