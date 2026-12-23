const yup = require("yup");

const importGutendexSchema = yup.object().shape({
  gutendexId: yup.string().required("Gutendex id is required").trim(),
});

const gutendexSearchSchema = yup.object().shape({
  q: yup.string().required("Search query is required").trim(),
});

module.exports = {
  importGutendexSchema,
  gutendexSearchSchema,
};
