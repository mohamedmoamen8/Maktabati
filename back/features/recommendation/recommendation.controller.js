const RecommendationService = require("./recommendation.service");

exports.getRecommendations = async (req, res) => {
  const limit = (req.queryData && req.queryData.limit) || 10;
  const recommendations = await RecommendationService.getRecommendations(
    req.user.id,
    limit,
  );
  res.status(200).json({
    success: true,
    results: recommendations.length,
    data: recommendations,
  });
};
