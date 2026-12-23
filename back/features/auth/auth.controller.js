const AuthService = require("./auth.service");

exports.signup = async (req, res) => {
  const result = await AuthService.signup(req.body);
  res.status(201).json({ success: true, data: result });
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

exports.confirmEmail = async (req, res) => {
  const { user, token } = await AuthService.confirmEmail(
    req.body.email,
    req.body.code,
  );
  res.status(200).json({
    success: true,
    token,
    data: user,
  });
};

exports.resendVerification = async (req, res) => {
  const result = await AuthService.resendVerification(req.body.email);
  res.status(200).json({ success: true, data: result });
};

exports.forgotPassword = async (req, res) => {
  const result = await AuthService.forgotPassword(req.body.email);
  res.status(200).json({ success: true, data: result });
};

exports.resetPassword = async (req, res) => {
  const result = await AuthService.resetPassword(
    req.params.token,
    req.body.password,
  );
  res.status(200).json({ success: true, data: result });
};
