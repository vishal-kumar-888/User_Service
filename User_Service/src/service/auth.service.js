const { prisma } = require("../config/prisma");
const bcrypt = require("bcrypt");
const { generateOTPandStoreOtp, verifyOTP } = require("../utils/otp");
const { sendOTPMail, verifyOTPMail } = require("../utils/email");
const { config } = require("../config/index");
const {
  ConflictError,
  BadRequestError,
  ForbiddenError,
} = require("../utils/error");
const jwt = require("jsonwebtoken");
const RedisClientSingleton = require("../config/redis");
const redis = RedisClientSingleton.getInstance();
const {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  hashToken,
} = require("../utils/auth");

const SendOTP = async (firstname, lastname, email, password) => {
  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) {
    throw new ConflictError("User with this email already exists");
  }

  const hashedPassword = await bcrypt.hash(password, 12);
  const meta = { firstname, lastname, email, hashedPassword };
  const { otp, otpSessionId } = await generateOTPandStoreOtp(meta);
  await sendOTPMail(email, otp);
  // we are sending the OTP to the user's email synchronously here, but you might want to handle it asynchronously in a real-world application

  return otpSessionId;
};

const VerifyOTP = async (otp, otpSessionId) => {
  const meta = await verifyOTP(otp, otpSessionId);

  if (meta === null) {
    throw new BadRequestError("Invalid or expired OTP", "OTP_INVALID");
  }

  const user = await prisma.user.create({
    data: {
      firstName: meta.firstname,
      lastName: meta.lastname,
      email: meta.email,
      password: meta.hashedPassword,
      emailVerified: true,
    },
  });

  await verifyOTPMail(meta.email);

  return user;
};
// login

const loginUser = async (email, password, deviceId) => {
  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (!existingUser) {
    throw new BadRequestError("User with this email does not exist");
  }

  const isPasswordValid = await bcrypt.compare(password, existingUser.password);
  if (!isPasswordValid) {
    throw new BadRequestError("Invalid password");
  }
  const accessToken = generateAccessToken(existingUser.id);
  const refreshToken = generateRefreshToken(existingUser.id);
  const { jti } = jwt.decode(refreshToken);

  await redis.set(
    `refresh_token:${existingUser.id}:${deviceId}`,
    jti,
    "EX",
    config.REFRESH_TOKEN_EXP_SEC,
  );

  const { password: _password, ...safeUser } = existingUser;

  redis.set(
    `user:${existingUser.id}`,
    JSON.stringify(safeUser),
    "EX",
    config.REDIS_USER_TTL,
  );

  return { accessToken, refreshToken, loggedUser: safeUser };
};

const rotateRefreshToken = async (refreshToken, deviceId) => {
   
    const payload = verifyRefreshToken(refreshToken);
    const { id: userId, jti } = payload;
    const storedJti = await redis.get(`refresh_token:${userId}:${deviceId}`);

    if (!storedJti) {
      throw new ForbiddenError("Session Expired", "LOGIN_REQUIRED");
    }
    if (storedJti !== jti) {
       await redis.del(`refresh_token:${userId}:${deviceId}`);
      throw new ForbiddenError("Refresh token reused", "LOGIN_REQUIRED");
    }

    const newAccessToken = generateAccessToken(userId);
    const newRefreshToken = generateRefreshToken(userId);
    const { jti: newJti } = jwt.decode(newRefreshToken);

    await redis.set(
      `refresh_token:${userId}:${deviceId}`,
      newJti,
      "EX",
      config.REFRESH_TOKEN_EXP_SEC,
    );

    return { newAccessToken, newRefreshToken };
};
module.exports = { SendOTP, VerifyOTP, loginUser, rotateRefreshToken };
