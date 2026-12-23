const yup = require("yup");

const pageParamsSchema = yup.object().shape({
  id: yup
    .string()
    .required("Book id is required")
    .matches(/^[0-9a-fA-F]{24}$/, "Must be a valid id"),
  number: yup
    .number()
    .integer()
    .positive("Page number must be positive")
    .required("Page number is required"),
});

module.exports = {
  pageParamsSchema,
};
