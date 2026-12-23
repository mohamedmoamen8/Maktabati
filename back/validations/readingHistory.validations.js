const yup = require("yup");

const historyQuerySchema = yup.object().shape({
  page: yup.number().integer().positive(),
  limit: yup.number().integer().positive().max(100),
  sort: yup.string(),
});

module.exports = {
  historyQuerySchema,
};
