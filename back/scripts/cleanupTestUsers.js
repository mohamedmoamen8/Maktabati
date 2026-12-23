require("dotenv").config();
const mongoose = require("mongoose");
const apply = process.argv.includes("--apply");
(async () => {
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 20000 });
  const db = mongoose.connection;
  console.log("Database:", db.name, "| Mode:", apply ? "APPLY" : "DRY-RUN");
  const users = db.collection("users");
  const targets = await users.find({ email: /^admintest_/ }, { projection: { email: 1 } }).toArray();
  const ids = targets.map((u) => u._id);
  console.log("Test users found:", targets.length);
  targets.forEach((u) => console.log("  -", u.email));
  const related = ["readingprogresses", "readinghistories", "monthlyreports"];
  for (const n of related) console.log(n, "to delete:", await db.collection(n).countDocuments({ user: { $in: ids } }));
  if (apply && ids.length) {
    for (const n of related) console.log(n, "deleted:", (await db.collection(n).deleteMany({ user: { $in: ids } })).deletedCount);
    console.log("users deleted:", (await users.deleteMany({ _id: { $in: ids } })).deletedCount);
  } else if (!apply) console.log("DRY-RUN: nothing changed.");
  await mongoose.disconnect();
})().catch((e) => { console.error("FAILED:", e.message); process.exit(1); });
