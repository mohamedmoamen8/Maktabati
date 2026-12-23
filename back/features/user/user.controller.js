const UserService = require("./user.service");

exports.getMe = async (req, res) => {
  const user = await UserService.getMe(req.user.id);
  res.status(200).json({
    success: true,
    data: user,
  });
};

exports.getAllUsers = async (req, res) => {
  const { users, total, page } = await UserService.getAllUsers(req.query);
  res.status(200).json({
    success: true,
    results: users.length,
    total,
    page,
    data: users,
  });
};

exports.updateUserRole = async (req, res) => {
  const user = await UserService.updateUserRole(
    req.params.id,
    req.body.role,
    req.user.id,
  );
  res.status(200).json({ success: true, data: user });
};
