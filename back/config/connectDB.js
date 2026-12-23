require("dotenv").config({ path: require("path").join(__dirname, "../.env") });
const mongoose = require("mongoose");
mongoose.set("sanitizeFilter", true);

const connectDB = async () => {
  if (!process.env.MONGO_URI) {
    console.error(
      "MONGO_URI is not set. Create .env (see .env.example) and restart.",
    );
    process.exit(1);
  }
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB Connected: ${conn.connection.name}`);
  } catch (error) {
    console.error("Error connecting to MongoDB:", error);
    process.exit(1);
  }
};

module.exports = connectDB;
