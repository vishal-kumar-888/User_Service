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
};

module.exports = { config };
