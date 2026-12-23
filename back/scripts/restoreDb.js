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

const RESTORE_ORDER = [
  { name: "authors", Model: Author, file: "authors.json" },
  { name: "categories", Model: Category, file: "categories.json" },
  { name: "users", Model: User, file: "users.json" },
  { name: "books", Model: Book, file: "books.json" },
  { name: "pages", Model: Page, file: "pages.json" },
  {
    name: "readingprogresses",
    Model: ReadingProgress,
    file: "readingprogresses.json",
  },
  {
    name: "readinghistories",
    Model: ReadingHistory,
    file: "readinghistories.json",
  },
];

async function main() {
  const folder = process.argv[2];
  const apply = process.argv.includes("--apply");
  const includeUsers = process.argv.includes("--include-users");
  if (!folder) {
    console.error(
      "Usage: node scripts/restoreDb.js <backup-folder> [--apply] [--include-users]",
    );
    process.exitCode = 1;
    return;
  }
  await connectDB();
  console.log(`Database: ${mongoose.connection.name}`);
  console.log(`Mode: ${apply ? "APPLY" : "DRY-RUN"}`);

  const backupDir = path.resolve(folder);
  if (!fs.existsSync(backupDir) || !fs.statSync(backupDir).isDirectory()) {
    console.error(`Backup folder not found: ${backupDir}`);
    process.exitCode = 1;
    return;
  }

  for (const { name, Model, file } of RESTORE_ORDER) {
    const filePath = path.join(backupDir, file);
    if (!fs.existsSync(filePath)) {
      console.log(`${name}: ${file} not found, skipping.`);
      continue;
    }
    const docs = JSON.parse(fs.readFileSync(filePath, "utf8"));
    if (!Array.isArray(docs)) {
      console.log(`${name}: ${file} is not a JSON array, skipping.`);
      continue;
    }
    if (name === "users" && !includeUsers) {
      console.log(
        `${name}: ${file} has no password hashes; skipping users collection unless --include-users is passed.`,
      );
      continue;
    }
    console.log(`${name}: ${docs.length} document(s) in ${file}`);
    if (apply) {
      try {
        const result = await Model.insertMany(docs, { ordered: false });
        console.log(`  restored ${result.length} document(s) into ${name}`);
      } catch (error) {
        console.error(`  failed to restore ${name}:`, error.message);
      }
    } else {
      console.log(
        "  DRY-RUN: no documents were inserted. Re-run with --apply to restore.",
      );
    }
  }

  await mongoose.disconnect();
}

main()
  .catch((error) => {
    console.error("Restore failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
