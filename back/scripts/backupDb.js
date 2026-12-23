const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const connectDB = require("../config/connectDB");
const Book = require("../features/book/book.model");
const Page = require("../features/page/page.model");
const Author = require("../features/author/author.model");
const Category = require("../features/category/category.model");
const ReadingProgress = require("../features/readingProgress/readingProgress.model");
const ReadingHistory = require("../features/readingHistory/readingHistory.model");
const User = require("../features/user/user.model");

const COLLECTIONS = [
  { name: "books", Model: Book },
  { name: "pages", Model: Page },
  { name: "authors", Model: Author },
  { name: "categories", Model: Category },
  { name: "readingprogresses", Model: ReadingProgress },
  { name: "readinghistories", Model: ReadingHistory },
  { name: "users", Model: User },
];

const timestamp = (() => {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return (
    now.getFullYear() +
    pad(now.getMonth() + 1) +
    pad(now.getDate()) +
    "-" +
    pad(now.getHours()) +
    pad(now.getMinutes()) +
    pad(now.getSeconds())
  );
})();

async function main() {
  const apply = process.argv.includes("--apply");
  await connectDB();
  console.log(`Database: ${mongoose.connection.name}`);
  console.log(`Mode: ${apply ? "APPLY" : "DRY-RUN"}`);

  const backupDir = path.join(__dirname, "..", "backups", timestamp);
  fs.mkdirSync(backupDir, { recursive: true });

  const totals = {};
  let totalBytes = 0;

  for (const { name, Model } of COLLECTIONS) {
    const docs = await Model.find().lean();
    let count = docs.length;
    if (name === "users") {
      docs.forEach((doc) => {
        delete doc.password;
      });
    }
    const filePath = path.join(backupDir, `${name}.json`);
    const json = JSON.stringify(docs, null, 2);
    fs.writeFileSync(filePath, json, "utf8");
    const stat = fs.statSync(filePath);
    totals[name] = count;
    totalBytes += stat.size;
    console.log(
      `${name}: ${count} document(s) -> ${filePath} (${stat.size} bytes)`,
    );
  }

  console.log(`\nBackup folder: ${backupDir}`);
  console.log(
    `Total documents: ${Object.values(totals).reduce((a, b) => a + b, 0)}`,
  );
  console.log(`Total size: ${totalBytes} bytes`);
}

main()
  .catch((error) => {
    console.error("Backup failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
