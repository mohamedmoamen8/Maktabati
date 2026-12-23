const jwt = require("jsonwebtoken");

const JWT_SECRET = "your-super-secret-jwt-key-change-this-123456789";
const JWT_EXPIRES_IN = "7d";

const token = jwt.sign({ id: "test123" }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
console.log("Generated token:", token);

const parts = token.split(".");
const payload = JSON.parse(Buffer.from(parts[1], "base64").toString());
console.log("Payload:", payload);
console.log("iat:", payload.iat, new Date(payload.iat * 1000).toISOString());
console.log("exp:", payload.exp, new Date(payload.exp * 1000).toISOString());
console.log("Now:", Math.floor(Date.now() / 1000), new Date().toISOString());
console.log("Exp > Now:", payload.exp > Math.floor(Date.now() / 1000));

// Verify
try {
  const decoded = jwt.verify(token, JWT_SECRET);
  console.log("Verify: OK", decoded);
} catch (e) {
  console.log("Verify error:", e.message);
}
