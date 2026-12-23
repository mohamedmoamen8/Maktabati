const CategoryService = require("./category.service");

exports.getAllCategories = async (req, res) => {
  const { categories, total, page } = await CategoryService.getAllCategories(
    req.queryData || req.query,
  );
  res.status(200).json({
    success: true,
    results: categories.length,
    total,
    page,
    data: categories,
  });
};

exports.getCategoryById = async (req, res) => {
  const category = await CategoryService.getCategoryById(req.params.id);
  res.status(200).json({
    success: true,
    data: category,
  });
};

exports.createCategory = async (req, res) => {
  const category = await CategoryService.createCategory(req.body);
  res.status(201).json({
    success: true,
    data: category,
  });
};

exports.updateCategory = async (req, res) => {
  const category = await CategoryService.updateCategory(
    req.params.id,
    req.body,
  );
  res.status(200).json({
    success: true,
    data: category,
  });
};

exports.deleteCategory = async (req, res) => {
  await CategoryService.deleteCategory(req.params.id);
  res.status(200).json({
    success: true,
    message: "Category deleted",
  });
};
