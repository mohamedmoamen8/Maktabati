const mongoose = require("mongoose");
const connectDB = require("../config/connectDB");
const Book = require("../features/book/book.model");

async function main() {
  const apply = process.argv.includes("--apply");
  await connectDB();
  console.log(`Database: ${mongoose.connection.name}`);
  console.log(`Mode: ${apply ? "APPLY" : "DRY-RUN"}`);

  const indexes = await Book.collection.indexes();
  const textIndexes = indexes.filter((idx) =>
    Object.values(idx.key || {}).some((v) => v === "text"),
  );

  console.log(`\nIndexes on books collection (${indexes.length}):`);
  for (const idx of indexes) {
    console.log(`- ${idx.name} keys=${JSON.stringify(idx.key)}`);
  }

  if (textIndexes.length === 0) {
    console.log("\nNo text indexes found. Nothing to drop.");
  } else {
    console.log(
      `\nText index(es) found: ${textIndexes.map((i) => i.name).join(", ")}`,
    );
    if (apply) {
      for (const idx of textIndexes) {
        await Book.collection.dropIndex(idx.name);
        console.log(`Dropped text index: ${idx.name}`);
      }
    } else {
      console.log(
        "\nDRY-RUN: no indexes were dropped. Re-run with --apply to drop them.",
      );
    }
  }

  await mongoose.disconnect();
}

main()
  .catch((error) => {
    console.error("dropBookTextIndex failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
