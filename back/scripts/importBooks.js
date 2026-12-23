const mongoose = require("mongoose");
const connectDB = require("../config/connectDB");
const Book = require("../features/book/book.model");
const Page = require("../features/page/page.model");
const Category = require("../features/category/category.model");
const AuthorService = require("../features/author/author.service");
const { importGutendexBook } = require("../features/book/gutendex.service");

const PAGE_SIZE = 1500;
const LIMIT = parseInt(process.argv[2]) || 20;
const LANG_EN_TARGET = process.argv[3] ? parseInt(process.argv[3]) : 15;
const LANG_AR_TARGET = process.argv[4] ? parseInt(process.argv[4]) : 5;

const FIXED_CATEGORIES = [
  "Fiction",
  "Adventure",
  "Romance",
  "Mystery",
  "History",
  "Philosophy",
  "Science",
  "Poetry",
  "Children",
  "Travel",
  "Other",
];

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

function getTextUrl(formats) {
  if (!formats) return null;
  return (
    formats["text/plain; charset=utf-8"] ||
    formats["text/plain"] ||
    Object.entries(formats).find(([key]) =>
      key.startsWith("text/plain"),
    )?.[1] ||
    null
  );
}

async function getCoverUrl(book) {
  const gutendexCover = book.formats?.["image/jpeg"];
  if (gutendexCover) {
    return gutendexCover;
  }
  try {
    const res = await fetch(
      `https://openlibrary.org/search.json?title=${encodeURIComponent(book.title)}&limit=1`,
    );
    if (!res.ok) return undefined;
    const data = await res.json();
    const coverId = data.docs?.[0]?.cover_i;
    return coverId
      ? `https://covers.openlibrary.org/b/id/${coverId}-L.jpg`
      : undefined;
  } catch {
    return undefined;
  }
}

async function findOrCreateCategories(names = []) {
  const categories = [];
  for (const name of names) {
    let category = await Category.findOne({ name });
    if (!category) category = await Category.create({ name });
    categories.push(category._id);
  }
  return categories;
}

async function importBook(gutendexBook, lang) {
  const externalId = String(gutendexBook.id);
  const exists = await Book.exists({
    "source.provider": "gutendex",
    "source.externalId": externalId,
  });
  if (exists) {
    console.log(`Skip existing: ${gutendexBook.title}`);
    return false;
  }

  const textUrl = getTextUrl(gutendexBook.formats);
  if (!textUrl) {
    console.log(`Skip no text format: ${gutendexBook.title}`);
    return false;
  }

  const textRes = await fetch(textUrl);
  if (!textRes.ok) {
    console.log(
      `Skip text fetch failed (${textRes.status}): ${gutendexBook.title}`,
    );
    return false;
  }
  const text = await textRes.text();
  const cleanText = stripGutenbergBoilerplate(text);
  const pages = splitIntoPages(cleanText);
  if (pages.length === 0) {
    console.log(`Skip empty text: ${gutendexBook.title}`);
    return false;
  }

  const author = await AuthorService.findOrCreateByName(
    gutendexBook.authors?.[0]?.name || "Unknown",
  );

  const book = await Book.create({
    title: gutendexBook.title || "Untitled",
    author: author._id,
    subjects: gutendexBook.subjects || [],
    description:
      (gutendexBook.subjects || []).slice(0, 5).join(", ") || undefined,
    language: gutendexBook.languages?.[0] || lang,
    categories: await findOrCreateCategories(
      mapSubjectsToCategories(
        gutendexBook.subjects || [],
        gutendexBook.bookshelves || [],
      ),
    ),
    coverUrl: await getCoverUrl(gutendexBook),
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

  console.log(`Imported [${lang}]: ${book.title} (${pages.length} pages)`);
  return true;
}

async function fetchByLanguage(lang, target, alreadyImported) {
  let imported = 0;
  let page = 1;
  while (imported < target && page <= 10) {
    const res = await fetch(
      `https://gutendex.com/books?languages=${lang}&page=${page}`,
    );
    if (!res.ok) {
      throw new Error(`Gutendex fetch failed with status ${res.status}`);
    }
    const data = await res.json();
    if (!data.results || data.results.length === 0) {
      break;
    }
    for (const gutendexBook of data.results) {
      if (imported >= target) break;
      try {
        const langCode = (gutendexBook.languages?.[0] || lang).split("-")[0];
        if (langCode !== lang) continue;
        const result = await importGutendexBook(gutendexBook.id);
        if (!result.skipped) {
          imported += 1;
          alreadyImported += 1;
        }
      } catch (error) {
        console.error(
          `Failed to import "${gutendexBook.title}":`,
          error.message,
        );
      }
    }
    page += 1;
  }
  return { imported, alreadyImported };
}

async function main() {
  await connectDB();
  let totalImported = 0;

  const enResult = await fetchByLanguage("en", LANG_EN_TARGET, totalImported);
  totalImported += enResult.imported;
  console.log(`English imported: ${enResult.imported}/${LANG_EN_TARGET}`);

  const arResult = await fetchByLanguage("ar", LANG_AR_TARGET, totalImported);
  totalImported += arResult.imported;
  console.log(`Arabic imported: ${arResult.imported}/${LANG_AR_TARGET}`);

  console.log(`Done. Imported ${totalImported} book(s) total.`);
}

main()
  .catch((error) => {
    console.error("Import failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
