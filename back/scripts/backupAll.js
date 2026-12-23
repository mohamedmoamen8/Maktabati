require("dotenv").config();
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");

(async () => {
  await mongoose.connect(process.env.MONGO_URI, {
    serverSelectionTimeoutMS: 20000,
  });
  const db = mongoose.connection;
  console.log("Database:", db.name);

  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const dir = path.join(__dirname, "..", "backups", `full-${stamp}`);
  fs.mkdirSync(dir, { recursive: true });

  const EJSON = mongoose.mongo.BSON && mongoose.mongo.BSON.EJSON;
  const toText = (doc) => (EJSON ? EJSON.stringify(doc) : JSON.stringify(doc));
  if (!EJSON) console.log("Warning: EJSON not available, using plain JSON");

  const collections = await db.db.listCollections().toArray();
  let total = 0;
  for (const { name } of collections) {
    if (name.startsWith("system.")) continue;
    const file = path.join(dir, `${name}.json`);
    const out = fs.createWriteStream(file);
    const projection = name === "users" ? { password: 0 } : {};
    const cursor = db.db.collection(name).find({}, { projection });
    let count = 0;
    let first = true;
    out.write("[\n");
    for await (const doc of cursor) {
      out.write((first ? "" : ",\n") + toText(doc));
      first = false;
      count++;
      if (count % 5000 === 0) console.log(`  ${name}: ${count} ...`);
    }
    out.write("\n]\n");
    await new Promise((resolve) => out.end(resolve));
    total += count;
    console.log(
      `${name}: ${count} document(s), ${fs.statSync(file).size} bytes`,
    );
  }
  console.log("DONE. Total documents:", total);
  console.log("Folder:", dir);
  await mongoose.disconnect();
})().catch((err) => {
  console.error("BACKUP FAILED:", err.message);
  process.exit(1);
});
