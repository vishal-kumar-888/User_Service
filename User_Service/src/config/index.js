require("dotenv").config();

const config = {
  ServiceName: require("../../package.json").name,

  PORT: Number(process.env.PORT) || 3000,

  NODE_ENV: process.env.NODE_ENV || "development",

  LOG_LEVEL: process.env.LOG_LEVEL || "info",

  DATABASE_URL:
    process.env.DATABASE_URL ||
    "postgres://user:password@localhost:5432/mydatabase",

  REDIS_URL: process.env.REDIS_URL || "redis://localhost:6379",

  ALLOWED_ORIGINS:
    process.env.ALLOWED_ORIGINS ||
    "http://localhost:3000,http://localhost:4200",

  HOST: process.env.HOST || "localhost",

  SENDGRID_API_KEY: process.env.SENDGRID_API_KEY,
  SEND_MAIL: process.env.SEND_MAIL,
  OTP_TTL: Number(process.env.OTP_TTL) || 300,

  OTP_HMAC_SECRET: process.env.OTP_HMAC_SECRET || "your_hmac_secret_key",
  OTP_RATE_MAX_PER_HOUR: process.env.OTP_RATE_MAX_PER_HOUR || 5, // max OTP requests per hour
  OTP_MAX_VERIFY_ATTEMPTS: process.env.OTP_MAX_VERIFY_ATTEMPTS || 5, // max OTP verifications per hour

  JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET || "your_jwt_access_secret",
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || "your_jwt_refresh_secret",
  JWT_ACCESS_EXP: process.env.JWT_ACCESS_EXP || "15m",
  JWT_REFRESH_EXPIRATION: process.env.JWT_REFRESH_EXPIRATION || "7d",
  ACCESS_TOKEN_EXP_SEC: process.env.ACCESS_TOKEN_EXP_SEC || 900, // 15 minutes in seconds
  REFRESH_TOKEN_EXP_SEC: process.env.REFRESH_TOKEN_EXP_SEC || 604800, // 7 days in seconds
  REDIS_USER_TTL : process.env.REDIS_USER_TTL || 3600, // 1 hour in seconds
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID || "your_google_client_id",
  GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET || "your_google_client_secret",
};

module.exports = { config };
