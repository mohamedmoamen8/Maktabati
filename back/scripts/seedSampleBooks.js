const mongoose = require("mongoose");
const connectDB = require("../config/connectDB");
const Book = require("../features/book/book.model");
const Page = require("../features/page/page.model");
const Category = require("../features/category/category.model");
const AuthorService = require("../features/author/author.service");
const ReadingProgress = require("../features/readingProgress/readingProgress.model");
const ReadingHistory = require("../features/readingHistory/readingHistory.model");

const PAGE_SIZE = 1500;
const STORY_PAGE_SIZE = 900;

const STORIES_AR = {
  "الحديقة الهادئة": `في حي هادئ على أطراف المدينة، كانت Layla تبحث عن مكان تأوي إليه بعد أيام العمل الطويلة. كنت تمر كل مساء بشارع ضيق يقود إلى باب حديدي قديم، محاط بأسوار عالية مغطاة باللبلاب الأخضر. في أحد الأيام، وجدت الباب مفتوحًا على مصراعيه، فدخلت تدفع الفضول خطواتها إلى الداخل.

إذا بها تجد حديقة ضخمة لم ترَ مثلها من قبل. أشجار كثيفة تظلل الأرض، وزهور بألوان مختلفة تملأ الجو برائحتها العطرة، ונبع ماء صغير يتدفق في وسط الحديقة emits صوتًا هادئًا يريح النفس. جلست Layla على مقعد خشبي تحت شجرة توت قديمة، وأطلقت تنفسًا عميقًا شعرت فيه بالهدوء يعود إلى قلبها.

منذ ذلك اليوم، أصبحت الحديقة ملاذ Layla الخاص. تأتي إليها كل مساء لقراءة كتابها المفضل، أو لمجرد الجلوس والتأمل في حركة الأوراق التي تهتز مع النسيم. تعلمت في الحديقة أن الهدوء ليس غياب الصوت، بل حضور السكينة داخل الذات.`,
  "نجوم فوق الصحراء": `كانريقب الشمس يختفي خلف كثبان الرمال الذهبية، بينما يستعد راشد وزملاؤه لرحلة الليل في الصحراء العظيمة. حملوا معهم الماء والطعام وأجهزة تحديد الموقع، وانطلقوا في العتمة حيث لا يرى سوى القليل من ضوء النجوم.

مع غروب الشمس completely، بدأ السماء في الكشف عن سرها. آلاف النجوم تلمع فوق الرمال، ومجرة درب التبانة تمتد مثل حزام أبيض عبر الظلام. توقف راشد عن المشي ونظر إلى الأعلى، شعر بصغر حجمه أمام عظمة الكون، وفي الوقت نفسه بأهمية اللحظة التي يعيشها.

أشعل الفريق نارًا صغيرة في منتصف الليل، وحكوا قصصًا عن المسافرين القدامى الذين اعتمدوا على النجوم للهداية في الصحراء. تعلم راشد أن النجوم ليست مجرد أضواء في السماء، بل هي رموز للأمل والتوجيه لكل من يضل الطريق في 삶의 صحراء الواسعة.`,
  "صانع الساعات القديم": `في سوق قديمة Mitte المدينة، كانت هناك ساعة صغيرة يديرها صانع ساعات اسمه يوسف. كان يوسف رجلًا في الستين من عمره، لديه أيدي مهتزة قليلًا لكن قلبًا نابضًا بالحب للساعات meccanيكية. كان الناس يأتون إليه من كل مكان لإصلاح ساعاتهم القديمة التي توقفت عن العمل.

في يوم من الأيام، دخلت 젊은 فتاة تحمل ساعة جيب عتيقة تخص جدها الراحل. قالت ليوسف: "هذه الساعة توقفت منذ سنوات، وأريد أن تعمل مرة أخرى لتذكرني بصوت جدو." أخذ يوسف الساعة ونظر إليها بعناية، وجد أن الخلل بسيط لكن需耐ية ودقة لإصلاحه.

قضى يوسف 며칠ًا في تفكيك الساعة وتنظيف تروسها وتركيبها مرة أخرى. وفي اليوم الأخير، heard صوت تدق الساعة من جديد،%BD صبيحة ناعمة ملأت الورشة. بسمت الفتاة وشكرت يوسف، وعلم يوسف أن بعض الساعات لا تقيس الوقت فقط، بل تحتفظ بالذكريات والعواطف في كل دائرة من دوائرها.`,
};

function makeLorem(count) {
  const words = [
    "the",
    "be",
    "to",
    "of",
    "and",
    "a",
    "in",
    "that",
    "have",
    "I",
    "it",
    "for",
    "not",
    "on",
    "with",
    "he",
    "as",
    "you",
    "do",
    "at",
    "this",
    "but",
    "his",
    "by",
    "from",
    "they",
    "we",
    "say",
    "her",
    "she",
    "or",
    "an",
    "will",
    "my",
    "one",
    "all",
    "would",
    "there",
    "their",
    "what",
    "so",
    "up",
    "out",
    "if",
    "about",
    "who",
    "get",
    "which",
    "go",
    "me",
    "when",
    "make",
    "can",
    "like",
    "time",
    "no",
    "just",
    "him",
    "know",
    "take",
    "people",
    "into",
    "year",
    "your",
    "good",
    "some",
    "could",
    "them",
    "see",
    "other",
    "than",
    "then",
    "now",
    "look",
    "only",
    "come",
    "its",
    "over",
    "think",
    "also",
    "back",
    "after",
    "use",
    "two",
    "how",
    "our",
    "work",
    "first",
    "well",
    "way",
    "even",
    "new",
    "want",
    "because",
    "any",
    "these",
    "give",
    "day",
    "most",
    "us",
  ];
  let text = "";
  for (let i = 0; i < count; i++) {
    text += words[Math.floor(Math.random() * words.length)] + " ";
  }
  return text.trim();
}

function splitIntoPages(text, size = PAGE_SIZE) {
  const words = text.split(/\s+/).filter(Boolean);
  const pages = [];
  let current = "";
  for (const word of words) {
    if (word.length > size) {
      if (current) {
        pages.push(current);
        current = "";
      }
      for (let i = 0; i < word.length; i += size) {
        pages.push(word.slice(i, i + size));
      }
      continue;
    }
    if (current.length > 0 && current.length + 1 + word.length > size) {
      pages.push(current);
      current = word;
    } else {
      current = current ? `${current} ${word}` : word;
    }
  }
  if (current) pages.push(current);
  return pages;
}

async function findOrCreateCategory(name) {
  let category = await Category.findOne({ name });
  if (!category) {
    category = await Category.create({ name });
  }
  return category._id;
}

async function seedBook(data) {
  const exists = await Book.exists({ title: data.title });
  if (exists && !data.reset) {
    console.log(`Skip existing: ${data.title}`);
    return false;
  }

  const author = await AuthorService.findOrCreateByName(data.authorName);
  const categories = await Promise.all(
    data.categories.map(findOrCreateCategory),
  );

  const text = data.isArabic
    ? STORIES_AR[data.title] || ""
    : makeLorem(PAGE_SIZE * data.pagesPerBook);
  const pages = splitIntoPages(
    text,
    data.isArabic ? STORY_PAGE_SIZE : PAGE_SIZE,
  );

  const bookData = {
    title: data.title,
    author: author._id,
    subjects: data.subjects,
    description: data.description,
    categories,
    themeColor: data.themeColor,
    totalPages: pages.length,
    viewsCount: data.viewsCount,
    readsCount: data.readsCount,
    language: data.isArabic ? "ar" : "en",
    source: { provider: "sample", externalId: data.externalId },
  };

  const book = await Book.create(bookData);

  await Page.deleteMany({ book: book._id });
  await Page.insertMany(
    pages.map((content, index) => ({
      book: book._id,
      pageNumber: index + 1,
      content,
    })),
  );

  console.log(
    `Seeded: ${book.title} (${pages.length} pages, views=${data.viewsCount}, reads=${data.readsCount})`,
  );
  return true;
}

async function main() {
  const apply = process.argv.includes("--apply");
  const reset = process.argv.includes("--reset");
  await connectDB();
  console.log(`Database: ${mongoose.connection.name}`);
  console.log(`Mode: ${apply ? "APPLY" : "DRY-RUN"} ${reset ? "(RESET)" : ""}`);

  const books = [
    {
      title: "The Quiet Garden",
      authorName: "Eleanor Whitfield",
      categories: ["Fiction", "Nature", "Peace"],
      subjects: ["garden", "fiction", "peace"],
      description: "A peaceful story about finding calm in a hidden garden.",
      themeColor: "#8FBC8F",
      externalId: "sample-en-quiet-garden",
      viewsCount: 5,
      readsCount: 3,
      isArabic: false,
      pagesPerBook: 30,
    },
    {
      title: "Stars Over the Desert",
      authorName: "Marcus Holloway",
      categories: ["Fiction", "Adventure", "Desert"],
      subjects: ["desert", "stars", "adventure"],
      description: "A journey across the desert under a starry night sky.",
      themeColor: "#D2691E",
      externalId: "sample-en-stars-desert",
      viewsCount: 12,
      readsCount: 7,
      isArabic: false,
      pagesPerBook: 30,
    },
    {
      title: "The Old Clockmaker",
      authorName: "Sarah Jenkins",
      categories: ["Fiction", "Mystery", "History"],
      subjects: ["clockmaker", "mystery", "history"],
      description: "An old clockmaker discovers a secret in time itself.",
      themeColor: "#B8860B",
      externalId: "sample-en-clockmaker",
      viewsCount: 8,
      readsCount: 5,
      isArabic: false,
      pagesPerBook: 30,
    },
    {
      title: "الحديقة الهادئة",
      authorName: "نورة السعيد",
      categories: ["Fiction", "Travel", "Philosophy"],
      subjects: ["حديقة", "طبيعة", "سلام"],
      description: "قصة عن العثور على الهدوء في حديقة خفية.",
      themeColor: "#2E8B57",
      externalId: "sample-ar-quiet-garden",
      viewsCount: 20,
      readsCount: 15,
      isArabic: true,
    },
    {
      title: "نجوم فوق الصحراء",
      authorName: "محمد 빈 راشد",
      categories: ["Fiction", "Adventure", "Science"],
      subjects: ["صحراء", "نجوم", "مغامرة"],
      description: "رحلة عبر الصحراء تحت سماء مليئة بالنجوم.",
      themeColor: "#CD853F",
      externalId: "sample-ar-stars-desert",
      viewsCount: 35,
      readsCount: 28,
      isArabic: true,
    },
    {
      title: "صانع الساعات القديم",
      authorName: "فاطمة الزهراء",
      categories: ["Fiction", "Mystery", "History"],
      subjects: ["صانع ساعات", "غموض", "تاريخ"],
      description: "يصنع صانع الساعات القديم سرًا في الزمن نفسه.",
      themeColor: "#DAA520",
      externalId: "sample-ar-clockmaker",
      viewsCount: 18,
      readsCount: 12,
      isArabic: true,
    },
  ];

  if (reset) {
    console.log(
      "Will delete and recreate the following 6 sample books (matched by title):",
    );
    for (const data of books) {
      console.log(`- ${data.title}`);
    }
    if (!apply) {
      console.log(
        "\nDRY-RUN: no data was deleted or created. Re-run with --apply to apply the reset.",
      );
      await mongoose.disconnect();
      return;
    }
    for (const data of books) {
      const book = await Book.findOne({ title: data.title }).select("_id");
      if (book) {
        const pagesResult = await Page.deleteMany({ book: book._id });
        const progressResult = await ReadingProgress.deleteMany({
          book: book._id,
        });
        const historyResult = await ReadingHistory.deleteMany({
          book: book._id,
        });
        console.log(
          `Orphans removed for "${data.title}": pages=${pagesResult.deletedCount}, readingProgress=${progressResult.deletedCount}, readingHistory=${historyResult.deletedCount}`,
        );
        await Book.deleteOne({ title: data.title });
      }
    }
  }

  let seeded = 0;
  for (const data of books) {
    data.reset = reset;
    if (await seedBook(data)) seeded += 1;
  }
  console.log(`Done. Seeded ${seeded} new book(s).`);
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
