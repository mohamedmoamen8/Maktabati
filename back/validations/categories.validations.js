const yup = require("yup");

const addCategorySchema = yup.object().shape({
  name: yup
    .string()
    .required("Name is required")
    .trim()
    .min(2, "Name must be at least 2 characters"),
});

const updateCategorySchema = yup.object().shape({
  name: yup.string().trim().min(2, "Name must be at least 2 characters"),
});

const getCategoriesQuerySchema = yup.object().shape({
  page: yup.number().integer().positive(),
  limit: yup.number().integer().positive().max(100),
  sort: yup.string(),
  fields: yup.string(),
  search: yup.string(),
  includeEmpty: yup.string(),
});

module.exports = {
  addCategorySchema,
  updateCategorySchema,
  getCategoriesQuerySchema,
};
