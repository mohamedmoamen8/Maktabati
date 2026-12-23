const Page = require("./page.model");
const Book = require("../book/book.model");
const AppError = require("../../utils/AppError");

class PageService {
  static async getPage(bookId, pageNumber) {
    const book = await Book.findById(bookId);
    if (!book) {
      throw new AppError("Book not found", 404);
    }
    const page = await Page.findOne({ book: bookId, pageNumber });
    if (!page) {
      throw new AppError("Page not found", 404);
    }
    return { ...page.toObject(), totalPages: book.totalPages };
  }
}

module.exports = PageService;
