const yup = require("yup");

const monthlyReportQuerySchema = yup.object().shape({
  month: yup
    .string()
    .trim()
    .matches(/^\d{4}-(0[1-9]|1[0-2])$/, "Month must be in YYYY-MM format"),
});

module.exports = {
  monthlyReportQuerySchema,
};
