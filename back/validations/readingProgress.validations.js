const yup = require("yup");

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const progressParamsSchema = yup.object().shape({
  id: yup
    .string()
    .required("Book id is required")
    .matches(objectIdRegex, "Must be a valid id"),
});

const updateProgressSchema = yup.object().shape({
  lastPage: yup
    .number()
    .integer("Last page must be an integer")
    .min(1, "Last page must be at least 1")
    .required("Last page is required"),
  isFinished: yup.boolean(),
  minutes: yup.number().min(0, "Minutes cannot be negative"),
});

const progressQuerySchema = yup.object().shape({
  page: yup.number().integer().positive(),
  limit: yup.number().integer().positive().max(100),
  sort: yup.string(),
});

module.exports = {
  progressParamsSchema,
  updateProgressSchema,
  progressQuerySchema,
};
