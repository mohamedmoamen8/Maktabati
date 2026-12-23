require("dotenv").config({ path: require("path").join(__dirname, ".env") });
const express = require("express");
const morgan = require("morgan");
const helmet = require("helmet");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const globalError = require("./middleware/globalError.js");
const authRoutes = require("./features/auth/auth.routes");
const userRoutes = require("./features/user/user.routes");
const categoryRoutes = require("./features/category/category.routes");
const bookRoutes = require("./features/book/book.routes");
const pageRoutes = require("./features/page/page.routes");
const readingProgressRoutes = require("./features/readingProgress/readingProgress.routes");
const readingHistoryRoutes = require("./features/readingHistory/readingHistory.routes");
const recommendationRoutes = require("./features/recommendation/recommendation.routes");
const authorRoutes = require("./features/author/author.routes");
const reportsRoutes = require("./features/reports/reports.routes");
const adminRoutes = require("./features/admin/admin.routes");

const app = express();
app.set("query parser", "extended");
app.set("trust proxy", true);

app.use(morgan("dev"));
app.use(helmet());

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:4200")
  .split(",")
  .map((u) => u.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error("Not allowed by CORS"));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Authorization", "Content-Type"],
  }),
);

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
});
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
});

app.use(express.json({ limit: "10kb" }));

app.get("/", (req, res) => {
  res
    .status(200)
    .json({ success: true, message: "Welcome to the Maktabati API" });
});

app.get("/health", (req, res) => {
  res.status(200).json({ success: true, status: "ok" });
});

app.use("/api/v1", apiLimiter);
app.use("/api/v1/auth", authLimiter, authRoutes);
app.use("/api/v1/me", userRoutes);
app.use("/api/v1/users", userRoutes.adminRouter);
app.use("/api/v1/categories", categoryRoutes);
app.use("/api/v1/books", bookRoutes);
app.use("/api/v1/books", pageRoutes);
app.use("/api/v1/books", readingProgressRoutes);
app.use("/api/v1/me", readingProgressRoutes);
app.use("/api/v1/me", readingHistoryRoutes);
app.use("/api/v1/me", recommendationRoutes);
app.use("/api/v1/authors", authorRoutes);
app.use("/api/v1/admin", adminRoutes);
app.use("/api/v1/me", reportsRoutes);

app.use((req, res) => {
  res.status(404).json({ success: false, error: "Route not found" });
});

app.use(globalError);

module.exports = app;
