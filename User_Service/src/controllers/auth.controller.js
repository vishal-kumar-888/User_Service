const  asynHandler  = require('../utils/asyncHandler');
const { BadRequestError } = require('../utils/error');
const { config } = require('../config/index');
const authService = require('../service/auth.service');

  const sendOTP = asynHandler(async (req, res) => {
  const { firstname, lastname, email, password, confirmPassword } = req.body;

  if (!firstname || !lastname || !email || !password || !confirmPassword) {
    throw new BadRequestError('All fields are required');
  }

    if(password !== confirmPassword) {
      throw new BadRequestError('Passwords do not match');
    }

    const optSessionId = await authService.SendOTP(firstname, lastname, email, password);

    res.cookie('otpSessionId', optSessionId, {
      httpOnly: true,
      secure: config.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: config.OTP_TTL * 1000, // 5 minutes
      path: '/'
    });

    res.status(200).json({
      success: true,
      message: 'OTP sent successfully. Please check your email.',
    });
});

module.exports = { sendOTP };