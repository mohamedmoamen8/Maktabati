const AuthService = require("./auth.service");

exports.signup = async (req, res) => {
  const { user, token } = await AuthService.signup(req.body);
  res.status(201).json({
    success: true,
    token,
    data: user,
  });
};

exports.login = async (req, res) => {
  const { user, token } = await AuthService.login(
    req.body.email,
    req.body.password,
  );
  res.status(200).json({
    success: true,
    token,
    data: user,
  });
};
