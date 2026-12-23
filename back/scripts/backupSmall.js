require("dotenv").config();
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");

const withPages = process.argv.includes("--with-pages");
const names = [
  "users",
  "authors",
  "categories",
  "books",
  "readingprogresses",
  "readinghistories",
  "monthlyreports",
];
if (withPages) names.push("pages");

const withTimeout = (promise, ms, label) =>
  Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(
        () => reject(new Error(`${label} timed out after ${ms / 1000}s`)),
        ms,
      ),
    ),
  ]);

(async () => {
  console.log("Connecting...");
  await mongoose.connect(process.env.MONGO_URI, {
    serverSelectionTimeoutMS: 20000,
  });
  const db = mongoose.connection.db;
  console.log("Connected. Database:", db.databaseName);

  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const dir = path.join(__dirname, "..", "backups", `small-${stamp}`);
  fs.mkdirSync(dir, { recursive: true });

  const EJSON = mongoose.mongo.BSON && mongoose.mongo.BSON.EJSON;
  const stringify = (docs) =>
    EJSON ? EJSON.stringify(docs) : JSON.stringify(docs);

  for (const name of names) {
    console.log(`Starting ${name} ...`);
    const projection = name === "users" ? { password: 0 } : {};
    const docs = await withTimeout(
      db.collection(name).find({}, { projection }).toArray(),
      90000,
      name,
    );
    fs.writeFileSync(path.join(dir, `${name}.json`), stringify(docs));
    console.log(`${name}: ${docs.length} document(s) saved`);
  }
  console.log("DONE. Folder:", dir);
  await mongoose.disconnect();
})().catch((err) => {
  console.error("FAILED:", err.message);
  process.exit(1);
});
