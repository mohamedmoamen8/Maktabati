const ReadingHistoryService = require("./readingHistory.service");

exports.getMyHistory = async (req, res) => {
  const { history, total, page } = await ReadingHistoryService.getMyHistory(
    req.user.id,
    req.queryData || req.query,
  );
  res.status(200).json({
    success: true,
    results: history.length,
    total,
    page,
    data: history,
  });
};
