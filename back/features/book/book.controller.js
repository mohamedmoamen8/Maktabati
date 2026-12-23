const BookService = require("./book.service");

exports.getAllBooks = async (req, res) => {
  const { books, total, page } = await BookService.getAllBooks(
    req.queryData || req.query,
    req.user,
  );
  res.status(200).json({
    success: true,
    results: books.length,
    total,
    page,
    data: books,
  });
};

exports.getBookById = async (req, res) => {
  const book = await BookService.getBookById(req.params.id);
  res.status(200).json({
    success: true,
    data: book,
  });
};

exports.incrementView = async (req, res) => {
  const result = await BookService.incrementView(req.params.id);
  res.status(200).json(result);
};

exports.getBookProgress = async (req, res) => {
  const progress = await BookService.getProgressForBook(
    req.user.id,
    req.params.id,
  );
  res.status(200).json({
    success: true,
    data: progress,
  });
};

exports.createBook = async (req, res) => {
  const book = await BookService.createBook(req.body, req.file);
  res.status(201).json({
    success: true,
    data: book,
  });
};

exports.updateBook = async (req, res) => {
  const book = await BookService.updateBook(req.params.id, req.body, req.file);
  res.status(200).json({
    success: true,
    data: book,
  });
};

exports.deleteBook = async (req, res) => {
  await BookService.deleteBook(req.params.id);
  res.status(204).end();
};
