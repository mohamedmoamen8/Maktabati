const ReportsService = require("./reports.service");

exports.getMonthlyReport = async (req, res) => {
  const month = req.queryData ? req.queryData.month : undefined;
  const report = await ReportsService.getMonthlyReport(req.user.id, month);
  res.status(200).json({
    success: true,
    data: report,
  });
};
