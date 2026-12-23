const mongoose = require("mongoose");
const connectDB = require("../config/connectDB");
const Book = require("../features/book/book.model");
const Page = require("../features/page/page.model");
const ReadingProgress = require("../features/readingProgress/readingProgress.model");

const PAGE_SIZE = 1000;

function splitIntoPages(text) {
  const words = text.split(/\s+/).filter(Boolean);
  const pages = [];
  let current = "";
  for (const word of words) {
    if (word.length > PAGE_SIZE) {
      if (current) {
        pages.push(current);
        current = "";
      }
      for (let i = 0; i < word.length; i += PAGE_SIZE) {
        pages.push(word.slice(i, i + PAGE_SIZE));
      }
      continue;
    }
    if (current.length > 0 && current.length + 1 + word.length > PAGE_SIZE) {
      pages.push(current);
      current = word;
    } else {
      current = current ? `${current} ${word}` : word;
    }
  }
  if (current) pages.push(current);
  return pages;
}

function stripGutenbergBoilerplate(text) {
  if (!text) return text;
  const startMatch = text.match(/\*\*\* START OF[^*]*\*\*\*/);
  const endMatch = text.match(/\*\*\* END OF[^*]*\*\*\*/);
  let start = 0;
  if (startMatch) start = startMatch.index + startMatch[0].length;
  let end = text.length;
  if (endMatch) end = endMatch.index;
  if (end < start) end = text.length;
  return text.slice(start, end).trim();
}

async function main() {
  const apply = process.argv.includes("--apply");
  await connectDB();
  console.log(`Database: ${mongoose.connection.name}`);
  console.log(`Mode: ${apply ? "APPLY" : "DRY-RUN"}`);

  const firstPages = await Page.find({ pageNumber: 1 }, "book content").lean();
  const boilerplateBooks = [];
  for (const page of firstPages) {
    if (/Project Gutenberg/.test(page.content || "")) {
      boilerplateBooks.push(page.book);
    }
  }

  const books = await Book.find(
    { _id: mongoose.trusted({ $in: boilerplateBooks }) },
    "_id title totalPages",
  ).lean();
  console.log(
    `\nBooks whose page 1 contains "Project Gutenberg": ${books.length}`,
  );
  for (const book of books) {
    console.log(`- ${book.title} (${book._id}, totalPages=${book.totalPages})`);
  }

  let processed = 0;
  let progressAffected = 0;
  if (apply) {
    for (const book of books) {
      const existing = await Page.find({ book: book._id })
        .sort({ pageNumber: 1 })
        .select("content")
        .lean();
      const fullText = existing.map((p) => p.content).join("\n");
      const cleanText = stripGutenbergBoilerplate(fullText);
      const pages = splitIntoPages(cleanText);
      const oldTotal = book.totalPages;
      const newTotal = pages.length;

      await Page.deleteMany({ book: book._id });
      await Page.insertMany(
        pages.map((content, index) => ({
          book: book._id,
          pageNumber: index + 1,
          content,
        })),
      );
      await Book.updateOne(
        { _id: book._id },
        { $set: { totalPages: newTotal } },
      );

      if (newTotal < oldTotal) {
        const progressResult = await ReadingProgress.updateMany(
          { book: book._id, lastPage: mongoose.trusted({ $gt: newTotal }) },
          { $set: { lastPage: newTotal } },
        );
        progressAffected += progressResult.modifiedCount;
      }
      processed += 1;
      console.log(`Rebuilt ${book.title}: ${oldTotal} -> ${newTotal} pages`);
    }
    console.log(`\nProcessed ${processed} books.`);
    console.log(`ReadingProgress documents clamped: ${progressAffected}`);
  }

  await mongoose.disconnect();
}

main()
  .catch((error) => {
    console.error("Rebuild pages failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
