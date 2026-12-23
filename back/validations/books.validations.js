const yup = require("yup");

const objectId = yup
  .string()
  .matches(/^[0-9a-fA-F]{24}$/, "Must be a valid id");

const bookParamsSchema = yup.object().shape({
  id: objectId.required("Book id is required"),
});

const addBookSchema = yup.object().shape({
  title: yup
    .string()
    .required("Title is required")
    .trim()
    .min(2, "Title must be at least 2 characters"),
  author: yup.string().required("Author is required").trim(),
  subjects: yup.array().of(yup.string().trim()).optional(),
  description: yup.string().trim(),
  language: yup.string().trim(),
  categories: yup.array().of(objectId).optional(),
  coverUrl: yup.string().url("Cover URL must be valid"),
  backgroundUrl: yup.string().url("Background URL must be valid"),
  themeColor: yup
    .string()
    .matches(
      /^#[0-9a-fA-F]{6}$/,
      "Theme color must be a hex color like #1a2b3c",
    ),
  totalPages: yup.number().integer().min(0),
  source: yup
    .object()
    .shape({
      provider: yup.string().trim(),
      externalId: yup.string().trim(),
    })
    .optional(),
});

const updateBookSchema = yup.object().shape({
  title: yup.string().trim().min(2, "Title must be at least 2 characters"),
  author: yup.string().trim(),
  subjects: yup.array().of(yup.string().trim()).optional(),
  description: yup.string().trim(),
  language: yup.string().trim(),
  categories: yup.array().of(objectId).optional(),
  coverUrl: yup.string().url("Cover URL must be valid"),
  backgroundUrl: yup.string().url("Background URL must be valid"),
  themeColor: yup
    .string()
    .matches(
      /^#[0-9a-fA-F]{6}$/,
      "Theme color must be a hex color like #1a2b3c",
    ),
  totalPages: yup.number().integer().min(0),
  source: yup
    .object()
    .shape({
      provider: yup.string().trim(),
      externalId: yup.string().trim(),
    })
    .optional(),
});

const booksQuerySchema = yup.object().shape({
  search: yup.string().trim(),
  category: yup.string().trim(),
  language: yup.string().trim().oneOf(["ar", "en"]),
  content: yup.string().trim().oneOf(["all", "missing"]),
  sort: yup
    .string()
    .oneOf(
      ["mostRead", "mostViewed", "newest"],
      "Sort must be one of: mostRead, mostViewed, newest",
    ),
  page: yup.number().integer().positive(),
  limit: yup.number().integer().positive().max(100),
  fields: yup.string().trim(),
  includeEmpty: yup.boolean().optional(),
});

module.exports = {
  addBookSchema,
  updateBookSchema,
  booksQuerySchema,
  bookParamsSchema,
};
