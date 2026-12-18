const { prisma } = require("../config/prisma");
const bcrypt = require("bcrypt");
const { generateOTPandStoreOtp, verifyOTP } = require("../utils/otp");
const { sendOTPMail, verifyOTPMail } = require("../utils/email");
const { config } = require("../config/index");
const { OAuth2Client } = require("google-auth-library");
const client = new OAuth2Client(config.GOOGLE_CLIENT_ID);
const {
  ConflictError,
  BadRequestError,
  ForbiddenError,
  UnauthorizedError,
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

// const verifyGoogleIdToken = async (idToken, deviceId) => {
//   const ticket = await client.verifyIdToken({
//     idToken,
//     audience: config.GOOGLE_CLIENT_ID,
//   });

//   console.log("Google OAuth client initialized:", !!client);

//   const payload = ticket.getPayload();
//   if (!payload.sub || !payload.email) {
//     throw new UnauthorizedError("Invalid Google ID token");
//   }
//   const googleUser = {
//     provider: payload.iss,
//     providerId: payload.sub,
//     email: payload.email,
//     firstName: payload.given_name || "",
//     lastName: payload.family_name || "",
//     emailVerified: payload.email_verified || false,
//   };

//   const user = await prisma.$transaction(async (tx) => {
//     const googleAuth = await tx.AuthProvider.findUnique({
//       where: {
//         provider_providerId: {
//           provider: googleUser.provider,
//           providerId: googleUser.providerId,
//         },
//       },
//       include: {
//         user: true,
//       },
//     });

//     if (googleAuth) {
//       return googleAuth.user;
//     }

//     let existingUser = await tx.user.findUnique({
//       where: { email: googleUser.email },
//     });

//     if (existingUser) {
//       await tx.AuthProvider.create({
//         data: {
//           provider: googleUser.provider,
//           providerId: googleUser.providerId,
//           userId: existingUser.id,
//         },
//       });
//       return existingUser;
//     }

//     return await tx.user.create({
//       data: {
//         firstName: googleUser.firstName,
//         lastName: googleUser.lastName,
//         email: googleUser.email,
//         emailVerified: googleUser.emailVerified,
//         authProvider: {
//           create: {
//             provider: googleUser.provider,
//             providerId: googleUser.providerId,
//           },
//         },
//       },
//     });
//   });

//   const accessToken = generateAccessToken(user.id);
//   const refreshToken = generateRefreshToken(user.id);
//   const { jti } = jwt.decode(refreshToken);

//   await redis.set(
//     `refresh_token:${user.id}:${deviceId}`,
//     jti,
//     "EX",
//     config.REFRESH_TOKEN_EXP_SEC,
//   );
//   const { password: _password, ...safeUser } = user;
//   await redis.set(
//     `user:${user.id}`,
//     JSON.stringify(safeUser),
//     "EX",
//     config.REDIS_USER_TTL,
//   );

//   return { accessToken, refreshToken, loggedUser: safeUser };
// };


const verifyGoogleIdToken = async (idToken, deviceId) => {
  // 1. Verify Google ID token
  const ticket = await client.verifyIdToken({
    idToken,
    audience: config.GOOGLE_CLIENT_ID,
  });

  const payload = ticket.getPayload();

  if (!payload?.sub || !payload?.email) {
    throw new UnauthorizedError("Invalid Google ID token");
  }

  // 2. Extract Google user information
  const googleUser = {
    provider: "google",
    providerId: payload.sub,
    email: payload.email,
    firstName: payload.given_name || "",
    lastName: payload.family_name || "",
    emailVerified: payload.email_verified === true,
  };

  // 3. Find or create user
  const user = await prisma.$transaction(async (tx) => {
    const googleAuth = await tx.authProvider.findUnique({
      where: {
        provider_providerId: {
          provider: googleUser.provider,
          providerId: googleUser.providerId,
        },
      },
      include: {
        user: true,
      },
    });

    // Existing Google account
    if (googleAuth) {
      return googleAuth.user;
    }

    // Check whether email already exists
    const existingUser = await tx.user.findUnique({
      where: {
        email: googleUser.email,
      },
    });

    // Link Google account to existing user
    if (existingUser) {
      await tx.authProvider.create({
        data: {
          provider: googleUser.provider,
          providerId: googleUser.providerId,
          userId: existingUser.id,
        },
      });

      return existingUser;
    }

    // Create new user with Google provider
    return await tx.user.create({
      data: {
        firstName: googleUser.firstName,
        lastName: googleUser.lastName,
        email: googleUser.email,
        emailVerified: googleUser.emailVerified,

        AuthProvider: {
          create: {
            provider: googleUser.provider,
            providerId: googleUser.providerId,
          },
        },
      },
    });
  });

  // 4. Generate application tokens
  const accessToken = generateAccessToken(user.id);
  const refreshToken = generateRefreshToken(user.id);

  const decodedToken = jwt.decode(refreshToken);

  if (!decodedToken?.jti) {
    throw new Error("Refresh token JTI missing");
  }

  // 5. Store refresh token identifier in Redis
  await redis.set(
    `refresh_token:${user.id}:${deviceId}`,
    decodedToken.jti,
    "EX",
    config.REFRESH_TOKEN_EXP_SEC
  );

  // 6. Remove password from response
  const { password: _password, ...safeUser } = user;

  // 7. Cache user information
  await redis.set(
    `user:${user.id}`,
    JSON.stringify(safeUser),
    "EX",
    config.REDIS_USER_TTL
  );

  // 8. Return authentication response
  return {
    accessToken,
    refreshToken,
    loggedUser: safeUser,
  };
};



module.exports = {
  SendOTP,
  VerifyOTP,
  loginUser,
  rotateRefreshToken,
  verifyGoogleIdToken,
};
