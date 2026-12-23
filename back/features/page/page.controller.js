const PageService = require("./page.service");

exports.getPage = async (req, res) => {
  const page = await PageService.getPage(req.params.id, req.params.number);
  res.status(200).json({
    success: true,
    data: page,
  });
};
