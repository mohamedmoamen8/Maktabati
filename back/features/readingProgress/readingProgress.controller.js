const ReadingProgressService = require("./readingProgress.service");

exports.upsertProgress = async (req, res) => {
  const progress = await ReadingProgressService.upsertProgress(
    req.user.id,
    req.params.id,
    req.body,
  );
  res.status(200).json({
    success: true,
    data: progress,
  });
};

exports.getMyProgress = async (req, res) => {
  const { progress, total, page } = await ReadingProgressService.getMyProgress(
    req.user.id,
    req.queryData || req.query,
  );
  res.status(200).json({
    success: true,
    results: progress.length,
    total,
    page,
    data: progress,
  });
};
