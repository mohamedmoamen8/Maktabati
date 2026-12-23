const yup = require("yup");

const recommendationsQuerySchema = yup.object().shape({
  limit: yup.number().integer().positive().max(20).default(10),
});

module.exports = {
  recommendationsQuerySchema,
};
