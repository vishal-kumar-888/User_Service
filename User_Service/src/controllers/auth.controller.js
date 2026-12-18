const  asynHandler  = require('../utils/asyncHandler');
const { BadRequestError,UnhandledError, UnauthorizedError } = require('../utils/error');
const { config } = require('../config/index');
const authService = require('../service/auth.service');
const {getDiverFingerprint}  = require('../utils/deviceFingerprint');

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

const verifyOTP = asynHandler(async (req, res) => {

    const { otp } = req.body || {};
    const otpSessionId = req.cookies?.otpSessionId;

    if (!otp || !otpSessionId) {
        throw new BadRequestError(
            `Missing ${!otp ? "OTP" : "session ID"}`
        );
    }

    const user = await authService.VerifyOTP(otp, otpSessionId);

    res.clearCookie('otpSessionId', { path: '/' });

    return res.status(200).json({
        success: true,
        message: 'OTP verified successfully',
        data: user
    });
});

// login

const login = asynHandler(async (req, res) => {
    const { email, password } = req.body || {};

    if (!email || !password) {
        throw new BadRequestError(
            `Missing ${!email ? "email" : "password"}`
        );
    }

    const DeviceId = getDiverFingerprint(req);
    const { accessToken, refreshToken ,loggedUser} = await authService.loginUser(email, password, DeviceId);


    res.cookie('refreshToken', refreshToken, {
        httpOnly: true,
        secure: config.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: config.REFRESH_TOKEN_EXP_SEC, // 7 days
        path: '/'
    })
    res.cookie("accessToken", accessToken, {
      httpOnly: true,
      secure: config.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: config.ACCESS_TOKEN_EXP_SEC * 1000, // 7 days in milliseconds
      path: '/'

    }).status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        accessToken,
        refreshToken,
        loggedUser
      }
    });
});


const rotateRefreshToken = asynHandler(async (req, res) => {
    const refreshToken = req.cookies.refreshToken;
   
    if (!refreshToken) {
        throw new UnauthorizedError('Missing refresh token or access token');
    }

    const DeviceId = getDiverFingerprint(req);

    const { newAccessToken, newRefreshToken } = await authService.rotateRefreshToken(refreshToken, DeviceId);

    
    res.cookie("accessToken", newAccessToken, {
      httpOnly: true,
      secure: config.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: config.ACCESS_TOKEN_EXP_SEC * 1000, // 7 days in milliseconds
      path: '/'
    })
    res.cookie('refreshToken', newRefreshToken, {
        httpOnly: true,
        secure: config.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: config.REFRESH_TOKEN_EXP_SEC * 1000, // 7 days in milliseconds
        path: '/'
    }).status(200).json({
      success: true,
      message: 'Token rotated successfully'
    });
}); 

const verifyGoogleIdToken = asynHandler(async (req, res) => {
    const { idToken } = req.body || {};

    if (!idToken) {
        throw new BadRequestError('Missing Google ID token');
    }
    const deviceId = getDiverFingerprint(req);
    const { accessToken, refreshToken, loggedUser } = await authService.verifyGoogleIdToken(idToken, deviceId);

    res.cookie('accessToken', accessToken, {
        httpOnly: true,
        secure: config.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: config.ACCESS_TOKEN_EXP_SEC * 1000,
        path: '/'
    });
    res.cookie('refreshToken', refreshToken, {
        httpOnly: true,
        secure: config.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: config.REFRESH_TOKEN_EXP_SEC * 1000,
        path: '/'
    }).status(200).json({
        success: true,
        message: 'Google login successful',
        loggedUser
    });
});


module.exports = { sendOTP, verifyOTP, login, rotateRefreshToken, verifyGoogleIdToken };