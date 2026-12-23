const AuthorService = require("./author.service");

exports.getAllAuthors = async (req, res) => {
  const { authors, total, page } = await AuthorService.getAllAuthors(
    req.queryData || req.query,
  );
  res.status(200).json({
    success: true,
    results: authors.length,
    total,
    page,
    data: authors,
  });
};

exports.getAuthorById = async (req, res) => {
  const author = await AuthorService.getAuthorById(req.params.id);
  res.status(200).json({
    success: true,
    data: author,
  });
};

exports.createAuthor = async (req, res) => {
  const author = await AuthorService.createAuthor(req.body);
  res.status(201).json({
    success: true,
    data: author,
  });
};

exports.updateAuthor = async (req, res) => {
  const author = await AuthorService.updateAuthor(req.params.id, req.body);
  res.status(200).json({
    success: true,
    data: author,
  });
};

exports.deleteAuthor = async (req, res) => {
  await AuthorService.deleteAuthor(req.params.id);
  res.status(200).json({
    success: true,
    message: "Author deleted",
  });
};
