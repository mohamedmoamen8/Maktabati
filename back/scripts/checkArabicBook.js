const mongoose = require("mongoose");
const Book = require("../features/book/book.model");

mongoose.set("sanitizeFilter", true);

function dbNameFromUri(uri) {
  if (!uri) return null;
  const withoutScheme = uri.replace(/^mongodb(\+srv)?:\/\//, "");
  const at = withoutScheme.lastIndexOf("@");
  const hostPart = at === -1 ? withoutScheme : withoutScheme.slice(at + 1);
  const clean = hostPart.split(/[?#]/)[0];
  const slash = clean.indexOf("/");
  if (slash === -1) return "";
  return clean.slice(slash + 1);
}

async function main() {
  const apply = process.argv.includes("--apply");
  const testUri = process.env.MONGO_URI_TEST;
  const devUri = process.env.MONGO_URI;
  const testDb = dbNameFromUri(testUri) || "<unset>";
  const devDb = dbNameFromUri(devUri) || "<unset>";
  console.log(`Test database: ${testDb}`);
  console.log(`Dev database: ${devDb}`);

  if (!testUri) {
    console.error("MONGO_URI_TEST is not set. Aborting.");
    process.exitCode = 1;
    return;
  }
  if (devUri && testDb === devDb && testDb !== "") {
    console.error(
      "MONGO_URI_TEST points to the same database as MONGO_URI. Aborting to avoid writing to dev.",
    );
    process.exitCode = 1;
    return;
  }
  await mongoose.connect(testUri);
  console.log(`Database: ${mongoose.connection.name} (TEST)`);
  console.log(`Mode: ${apply ? "APPLY" : "DRY-RUN"}`);

  const tempBook = {
    title: "Temporary Arabic Check Book",
    author: new mongoose.Types.ObjectId(),
    subjects: ["test", "arabic"],
    language: "ar",
    categories: [],
    totalPages: 1,
  };

  if (apply) {
    const created = await Book.create(tempBook);
    console.log(
      `Inserted temporary Arabic book: ${created.title} (language=${created.language}, id=${created._id})`,
    );
    if (created.language !== "ar") {
      throw new Error("Arabic book language was not persisted as 'ar'");
    }
    await Book.deleteOne({ _id: created._id });
    console.log(
      "Deleted temporary Arabic book. Check passed: language 'ar' is accepted and no text-index error occurred.",
    );
  } else {
    console.log(
      "DRY-RUN: would insert a temporary Arabic book with language='ar' into the TEST database, then delete it. Re-run with --apply to execute.",
    );
  }

  await mongoose.disconnect();
}

main()
  .catch((error) => {
    console.error("Arabic book check failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
