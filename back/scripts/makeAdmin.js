const mongoose = require("mongoose");
const connectDB = require("../config/connectDB");
const User = require("../features/user/user.model");

async function main() {
  const apply = process.argv.includes("--apply");
  const email = process.argv[2];
  if (!email) {
    console.error("Usage: node scripts/makeAdmin.js <email> [--apply]");
    process.exitCode = 1;
    return;
  }
  await connectDB();
  console.log(`Database: ${mongoose.connection.name}`);
  console.log(`Mode: ${apply ? "APPLY" : "DRY-RUN"}`);

  const user = await User.findOne({ email }).select("+password").lean();
  if (!user) {
    console.error(`User not found: ${email}`);
    process.exitCode = 1;
    return;
  }
  console.log(`User: ${user.name} <${user.email}> role=${user.role}`);

  if (apply) {
    if (user.role === "admin") {
      console.log("Already an admin. No changes made.");
    } else {
      await User.updateOne({ _id: user._id }, { $set: { role: "admin" } });
      console.log(`Set role "admin" for ${email}.`);
    }
  } else {
    console.log(
      "DRY-RUN: no changes made. Re-run with --apply to set role 'admin'.",
    );
  }

  await mongoose.disconnect();
}

main()
  .catch((error) => {
    console.error("makeAdmin failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
