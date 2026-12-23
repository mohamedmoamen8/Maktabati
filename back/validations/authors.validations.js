const yup = require("yup");

const addAuthorSchema = yup.object().shape({
  name: yup
    .string()
    .required("Author name is required")
    .trim()
    .min(2, "Author name must be at least 2 characters")
    .max(100, "Author name must be at most 100 characters"),
  bio: yup.string().trim().max(2000, "Bio must be at most 2000 characters"),
  imageUrl: yup.string().url("Image URL must be valid"),
});

const updateAuthorSchema = yup.object().shape({
  name: yup
    .string()
    .trim()
    .min(2, "Author name must be at least 2 characters")
    .max(100, "Author name must be at most 100 characters"),
  bio: yup.string().trim().max(2000, "Bio must be at most 2000 characters"),
  imageUrl: yup.string().url("Image URL must be valid"),
});

const authorsQuerySchema = yup.object().shape({
  search: yup.string().trim(),
  sort: yup.string().trim(),
  page: yup.number().integer().positive(),
  limit: yup.number().integer().positive().max(100),
  fields: yup.string().trim(),
});

module.exports = {
  addAuthorSchema,
  updateAuthorSchema,
  authorsQuerySchema,
};
