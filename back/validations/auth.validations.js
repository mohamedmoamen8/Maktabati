const yup = require("yup");

const signupSchema = yup.object().shape({
  name: yup
    .string()
    .required("Name is required")
    .min(3, "Name must be at least 3 characters")
    .max(30, "Name cannot exceed 30 characters"),
  email: yup
    .string()
    .required("Email is required")
    .email("Please provide a valid email"),
  password: yup
    .string()
    .required("Password is required")
    .min(8, "Password must be at least 8 characters"),
  favoriteCategories: yup.array().of(yup.string()).optional(),
});

const loginSchema = yup.object().shape({
  email: yup
    .string()
    .required("Email is required")
    .email("Please provide a valid email"),
  password: yup
    .string()
    .required("Password is required")
    .min(8, "Password must be at least 8 characters"),
});

const forgotPasswordSchema = yup.object().shape({
  email: yup
    .string()
    .required("Email is required")
    .email("Please provide a valid email"),
});

const resetPasswordSchema = yup.object().shape({
  password: yup
    .string()
    .required("Password is required")
    .min(8, "Password must be at least 8 characters"),
});

const confirmEmailSchema = yup.object().shape({
  email: yup
    .string()
    .required("Email is required")
    .email("Please provide a valid email"),
  code: yup
    .string()
    .required("Code is required")
    .matches(/^\d{6}$/, "Code must be 6 digits"),
});

const resendVerificationSchema = yup.object().shape({
  email: yup
    .string()
    .required("Email is required")
    .email("Please provide a valid email"),
});

module.exports = {
  signupSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  confirmEmailSchema,
  resendVerificationSchema,
};
