const Book = require("./book.model");
const Page = require("../page/page.model");
const AuthorService = require("../author/author.service");
const Category = require("../category/category.model");
const AppError = require("../../utils/AppError");
const {
  stripGutenbergBoilerplate,
  splitIntoPages,
} = require("./bookContent.service");

const GUTENDEX_BASE = "https://gutendex.com/books";

const CATEGORY_KEYWORDS = {
  Fiction: [
    "fiction",
    "novel",
    "story",
    "stories",
    "tale",
    "tales",
    "literary",
    "خيال",
  ],
  Adventure: ["adventure", "مغامرة"],
  Romance: ["romance", "love"],
  Mystery: ["mystery", "detective", "crime", "murder", "غموض"],
  History: ["history", "historical", "تاريخ"],
  Philosophy: ["philosophy", "سلام"],
  Science: ["science", "صحراء"],
  Poetry: ["poetry", "poem"],
  Children: ["children", "juvenile", "kids"],
  Travel: ["travel", "طبيعة"],
};

function withTimeout(promise, ms) {
  let timeoutId;
  const timeout = new Promise((_, reject) => {
    timeoutId = setTimeout(
      () => reject(new Error("Gutendex request timed out")),
      ms,
    );
  });
  return Promise.race([promise, timeout]).finally(() =>
    clearTimeout(timeoutId),
  );
}

async function fetchGutendex(path) {
  const res = await withTimeout(fetch(`${GUTENDEX_BASE}${path}`), 5000);
  if (!res.ok) {
    throw new Error(`Gutendex fetch failed with status ${res.status}`);
  }
  return res.json();
}

function mapSubjectsToCategories(subjects = [], bookshelves = []) {
  const hits = new Set();
  const all = [...subjects, ...bookshelves].map((s) => String(s).toLowerCase());
  for (const category of Object.keys(CATEGORY_KEYWORDS)) {
    for (const keyword of CATEGORY_KEYWORDS[category]) {
      if (all.some((s) => s.includes(keyword))) {
        hits.add(category);
        break;
      }
    }
  }
  if (hits.size === 0) hits.add("Other");
  return [...hits];
}

async function findOrCreateCategories(names = []) {
  const ids = [];
  for (const name of names) {
    let category = await Category.findOne({ name });
    if (!category) category = await Category.create({ name });
    ids.push(category._id);
  }
  return ids;
}

async function searchGutendex(q) {
  const data = await fetchGutendex(`?search=${encodeURIComponent(q)}`);
  return (data.results || []).slice(0, 10).map((book) => ({
    id: book.id,
    title: book.title || "Untitled",
    author: book.authors?.[0]?.name || "Unknown",
    language: book.languages?.[0] || "en",
    coverUrl: book.formats?.["image/jpeg"] || undefined,
  }));
}

async function importGutendexBook(gutendexId) {
  const externalId = String(gutendexId);
  const exists = await Book.exists({
    "source.provider": "gutendex",
    "source.externalId": externalId,
  });
  if (exists) {
    return { skipped: true, externalId };
  }

  const gutendexBook = await fetchGutendex(`/${gutendexId}/`);
  const textUrl =
    gutendexBook.formats?.["text/plain; charset=utf-8"] ||
    gutendexBook.formats?.["text/plain"] ||
    null;
  if (!textUrl) {
    throw new AppError("No plain text format available for this book", 400);
  }

  const textRes = await withTimeout(fetch(textUrl), 5000);
  if (!textRes.ok) {
    throw new AppError("Failed to fetch book text from Gutendex", 400);
  }
  const text = await textRes.text();
  const cleanText = stripGutenbergBoilerplate(text);
  const pages = splitIntoPages(cleanText);
  if (pages.length === 0) {
    throw new AppError("No readable content found", 400);
  }

  const author = await AuthorService.findOrCreateByName(
    gutendexBook.authors?.[0]?.name || "Unknown",
  );
  const categories = await findOrCreateCategories(
    mapSubjectsToCategories(
      gutendexBook.subjects || [],
      gutendexBook.bookshelves || [],
    ),
  );

  const book = await Book.create({
    title: gutendexBook.title || "Untitled",
    author: author._id,
    subjects: gutendexBook.subjects || [],
    description:
      (gutendexBook.subjects || []).slice(0, 5).join(", ") || undefined,
    language: gutendexBook.languages?.[0] || "en",
    categories,
    coverUrl: gutendexBook.formats?.["image/jpeg"] || undefined,
    totalPages: pages.length,
    source: { provider: "gutendex", externalId },
  });

  await Page.insertMany(
    pages.map((content, index) => ({
      book: book._id,
      pageNumber: index + 1,
      content,
    })),
  );

  return { skipped: false, book };
}

module.exports = {
  searchGutendex,
  importGutendexBook,
};
