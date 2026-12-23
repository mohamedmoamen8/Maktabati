const yup = require("yup");

const booksQuerySchema = yup.object().shape({
  search: yup.string().trim(),
  category: yup.string().trim(),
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

async function test() {
  const testCases = [
    { includeEmpty: 'true' },
    { includeEmpty: 'false' },
    { includeEmpty: true },
    { includeEmpty: false },
    { includeEmpty: '1' },
    { includeEmpty: '' },
    {},
  ];

  for (const tc of testCases) {
    try {
      const result = await booksQuerySchema.validate(tc, { abortEarly: false, stripUnknown: true });
      console.log("Input:", JSON.stringify(tc), "=> Output:", JSON.stringify(result));
    } catch (e) {
      console.log("Input:", JSON.stringify(tc), "=> ERROR:", e.message);
    }
  }
}

test();
