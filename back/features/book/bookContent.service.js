const mongoose = require("mongoose");
const Book = require("./book.model");
const Page = require("../page/page.model");
const ReadingProgress = require("../readingProgress/readingProgress.model");
const AppError = require("../../utils/AppError");

const PAGE_SIZE = 1000;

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
  if (current) {
    pages.push(current);
  }
  return pages;
}

class BookContentService {
  static async uploadContent(bookId, text) {
    const book = await Book.findById(bookId);
    if (!book) {
      throw new AppError("Book not found", 404);
    }

    const cleanText = stripGutenbergBoilerplate(text);
    const pages = splitIntoPages(cleanText);
    if (pages.length === 0) {
      throw new AppError("No readable content found", 400);
    }

    const session = await mongoose.startSession();
    let result;
    try {
      result = await session.withTransaction(async () => {
        await Page.deleteMany({ book: bookId });
        const pageDocs = pages.map((content, index) => ({
          book: bookId,
          pageNumber: index + 1,
          content,
        }));
        await Page.insertMany(pageDocs, { session });

        const oldTotal = book.totalPages;
        book.totalPages = pages.length;
        await book.save({ session });

        if (pages.length < oldTotal) {
          await ReadingProgress.updateMany(
            { book: bookId, lastPage: { $gt: pages.length } },
            { $set: { lastPage: pages.length } },
            { session },
          );
        }
        return { pages: pages.length, totalPages: pages.length };
      });
    } finally {
      await session.endSession();
    }
    return result;
  }
}

module.exports = BookContentService;
