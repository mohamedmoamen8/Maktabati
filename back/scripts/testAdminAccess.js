const http = require("http");
const mongoose = require("mongoose");
const User = require("../features/user/user.model");

const BASE = "http://localhost:3000";
const TEST_EMAIL_ADMIN = `admintest_${Date.now()}@example.com`;
const TEST_EMAIL_USER = `usertest_${Date.now()}@example.com`;
const PASSWORD = "Password123";

let adminToken = null;
let userToken = null;
let failures = 0;

function request(options, body) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let data = "";
      res.on("data", (c) => (data += c));
      res.on("end", () =>
        resolve({ status: res.statusCode, body: data, headers: res.headers }),
      );
    });
    req.on("error", reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

function json(path, method = "GET", body, token) {
  const opts = {
    hostname: "localhost",
    port: 3000,
    path,
    method,
    headers: { "Content-Type": "application/json" },
  };
  if (token) opts.headers.Authorization = `Bearer ${token}`;
  return request(opts, body);
}

function assert(cond, msg) {
  if (!cond) {
    failures += 1;
    console.error(`FAIL: ${msg}`);
  } else {
    console.log(`PASS: ${msg}`);
  }
}

async function main() {
  const testUri = process.env.MONGO_URI_TEST;
  if (!testUri) {
    console.error(
      "MONGO_URI_TEST is not set. Tests cannot run (never use dev).",
    );
    process.exitCode = 1;
    return;
  }
  await mongoose.connect(testUri);
  console.log(`Connected to test DB: ${mongoose.connection.name}`);

  // 1) Normal signup: role sent as "admin" must stay "user"
  const signup = await json("/api/v1/auth/signup", "POST", {
    name: "Role Tester",
    email: TEST_EMAIL_USER,
    password: PASSWORD,
    role: "admin",
  });
  const signupBody = JSON.parse(signup.body || "{}");
  assert(signup.status === 200, "signup with role:admin returns 200");
  assert(
    signupBody.data && signupBody.data.role === "user",
    "signup role:admin stays user",
  );

  userToken = signupBody.token;

  // 2) Create admin user directly in the test DB
  const adminUser = await User.create({
    name: "Admin Tester",
    email: TEST_EMAIL_ADMIN,
    password: PASSWORD,
    role: "admin",
  });
  const login = await json("/api/v1/auth/login", "POST", {
    email: TEST_EMAIL_ADMIN,
    password: PASSWORD,
  });
  const loginBody = JSON.parse(login.body || "{}");
  assert(login.status === 200, "admin login returns 200");
  adminToken = loginBody.token;

  // 3) Normal user gets 403 on every admin route
  const adminRoutes = [
    [
      "POST",
      "/api/v1/books",
      { title: "x", author: "000000000000000000000000" },
    ],
    ["PATCH", "/api/v1/books/000000000000000000000001", { title: "x" }],
    ["DELETE", "/api/v1/books/000000000000000000000002", null],
    ["POST", "/api/v1/books/000000000000000000000003/content", null],
    ["POST", "/api/v1/admin/import/gutendex", { gutendexId: "1" }],
    ["GET", "/api/v1/admin/gutendex/search?q=x", null],
    ["GET", "/api/v1/admin/stats", null],
    ["GET", "/api/v1/users", null],
    ["PATCH", "/api/v1/users/000000000000000000000004/role", { role: "user" }],
    ["POST", "/api/v1/categories", { name: "x" }],
    ["POST", "/api/v1/authors", { name: "x" }],
  ];
  for (const [method, path, body] of adminRoutes) {
    const r = await json(path, method, body, userToken);
    assert(
      r.status === 403,
      `normal user ${method} ${path} -> 403 (got ${r.status})`,
    );
  }

  // 4) Admin succeeds on representative admin routes
  const rStats = await json("/api/v1/admin/stats", "GET", null, adminToken);
  assert(rStats.status === 200, "admin GET /admin/stats -> 200");
  const rSearch = await json(
    "/api/v1/admin/gutendex/search?q=test",
    "GET",
    null,
    adminToken,
  );
  assert(rSearch.status === 200, "admin GET /admin/gutendex/search -> 200");
  const rUsers = await json("/api/v1/users", "GET", null, adminToken);
  assert(rUsers.status === 200, "admin GET /api/v1/users -> 200");

  // 5) Admin cannot remove their own admin role
  const rSelf = await json(
    `/api/v1/users/${adminUser._id}/role`,
    "PATCH",
    { role: "user" },
    adminToken,
  );
  assert(rSelf.status === 403, "admin cannot remove own admin role -> 403");

  // 6) Oversized / wrong-type upload rejected (book cover > 2MB or non-image)
  const bigBuffer = Buffer.alloc(3 * 1024 * 1024);
  const boundary = "----WebKitFormBoundary";
  const multipart = [
    `--${boundary}`,
    `Content-Disposition: form-data; name="title"\r\n`,
    "Oversized",
    `--${boundary}`,
    `Content-Disposition: form-data; name="author"\r\n`,
    "000000000000000000000000",
    `--${boundary}`,
    `Content-Disposition: form-data; name="image"; filename="big.png"\r\n`,
    "Content-Type: image/png\r\n\r\n",
    bigBuffer.toString("binary"),
    `--${boundary}--\r\n`,
  ].join("\r\n");
  const rBig = await request(
    {
      hostname: "localhost",
      port: 3000,
      path: "/api/v1/books",
      method: "POST",
      headers: {
        Authorization: `Bearer ${adminToken}`,
        "Content-Type": `multipart/form-data; boundary=${boundary}`,
        "Content-Length": Buffer.byteLength(multipart),
      },
    },
    multipart,
  );
  assert(
    rBig.status === 400,
    `oversized cover upload rejected -> 400 (got ${rBig.status})`,
  );

  const wrongType = [
    `--${boundary}`,
    `Content-Disposition: form-data; name="title"\r\n`,
    "WrongType",
    `--${boundary}`,
    `Content-Disposition: form-data; name="author"\r\n`,
    "000000000000000000000000",
    `--${boundary}`,
    `Content-Disposition: form-data; name="image"; filename="doc.pdf"\r\n`,
    "Content-Type: application/pdf\r\n\r\n",
    "not an image",
    `--${boundary}--\r\n`,
  ].join("\r\n");
  const rWrong = await request(
    {
      hostname: "localhost",
      port: 3000,
      path: "/api/v1/books",
      method: "POST",
      headers: {
        Authorization: `Bearer ${adminToken}`,
        "Content-Type": `multipart/form-data; boundary=${boundary}`,
        "Content-Length": Buffer.byteLength(wrongType),
      },
    },
    wrongType,
  );
  assert(
    rWrong.status === 400,
    `wrong-type cover upload rejected -> 400 (got ${rWrong.status})`,
  );

  await mongoose.disconnect();
  console.log(
    failures === 0
      ? "\nAll admin access tests passed."
      : `\n${failures} test(s) failed.`,
  );
  process.exitCode = failures === 0 ? 0 : 1;
}

main().catch((error) => {
  console.error("Test runner failed:", error.message);
  process.exitCode = 1;
});
