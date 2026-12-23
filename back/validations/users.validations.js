const yup = require("yup");

const usersQuerySchema = yup.object().shape({
  page: yup.number().integer().positive(),
  limit: yup.number().integer().positive().max(100),
  sort: yup.string(),
  fields: yup.string(),
});

const updateUserRoleSchema = yup.object().shape({
  role: yup
    .string()
    .oneOf(["user", "admin"], "Role must be user or admin")
    .required(),
});

module.exports = {
  usersQuerySchema,
  updateUserRoleSchema,
};
