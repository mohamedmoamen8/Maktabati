const mongoose = require("mongoose");
const http = require("http");

const TEST_EMAIL = `admintest_${Date.now()}@example.com`;
const PASSWORD = "Password123";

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

async function main() {
  // Try signup first
  console.log("=== SIGNUP ===");
  const signup = await json("/api/v1/auth/signup", "POST", {
    name: "Admin Test",
    email: TEST_EMAIL,
    password: PASSWORD,
    role: "admin",
  });
  console.log("Signup status:", signup.status);
  console.log("Signup body:", signup.body.substring(0, 500));

  // Try login
  console.log("\n=== LOGIN ===");
  const login = await json("/api/v1/auth/login", "POST", { email: TEST_EMAIL, password: PASSWORD });
  console.log("Login status:", login.status);
  console.log("Login body:", login.body.substring(0, 500));
}

main().catch((err) => {
  console.error("Error:", err.message);
  process.exit(1);
});
