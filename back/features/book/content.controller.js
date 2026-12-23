const BookContentService = require("./bookContent.service");
const AppError = require("../../utils/AppError");

exports.uploadContent = async (req, res) => {
  if (req.file && req.file.mimetype !== "text/plain") {
    throw new AppError("Only .txt files (text/plain) are allowed", 400);
  }
  let text;
  if (req.file) {
    text = req.file.buffer.toString("utf8");
  } else if (req.body && typeof req.body.text === "string") {
    text = req.body.text;
  } else {
    throw new AppError("Provide a .txt file or a JSON body with { text }", 400);
  }
  const result = await BookContentService.uploadContent(req.params.id, text);
  res.status(200).json({ success: true, data: result });
};
