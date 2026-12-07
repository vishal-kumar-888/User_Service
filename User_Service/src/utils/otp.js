const { config } = require('../config/index');
const {
    TooManyRequestsError,
    BadRequestError
} = require('./error');
const otpGenerator = require('otp-generator');
const RedisClientSingleton = require('../config/redis');
const crypto = require('crypto'); 

const redis = RedisClientSingleton.getInstance();


const OTP_RATE_MAX_PER_HOUR = parseInt(config.OTP_RATE_MAX_PER_HOUR, 10);
const HMAC_SECRET = config.OTP_HMAC_SECRET;
const OTP_TTL = parseInt(config.OTP_TTL || '300',10);

function hmacFor(email,otp){
  return crypto.createHmac('sha256', HMAC_SECRET).update(`${email}:${otp}`).digest('hex');
}

async function generateOTPandStoreOtp(meta) {
  // Implementation for generating OTP
  const ratekey = `otp_rate_limit:${meta.email}`;
  const sentCount = parseInt((await redis.get(ratekey)) || "0", 10);

  if (sentCount >= OTP_RATE_MAX_PER_HOUR) {
    throw new TooManyRequestsError(
      "Too many OTP requests. Please try again later.",
      "OTP_RATE_LIMIT_EXCEEDED",
    );
  }

  const otp = otpGenerator.generate(6,{
    upperCaseAlphabets:false,
    lowerCaseAlphabets:false,
    specialChars:false
  });
  
  const otpSessionId = crypto.randomUUID();
  const hashed = hmacFor(meta.email,otp);
  console.log("______________________-",hashed)
  await redis.set(`otp:session:${otpSessionId}`,JSON.stringify({
    hashedOtp: hashed,
    meta
  }),'EX',OTP_TTL);

  await redis.incr(ratekey);
  await redis.expire(ratekey, 3600); // Expire in 1 hour

  return { otp, otpSessionId };

}



const MAX_ATTEMPTS = parseInt(config.OTP_MAX_VERIFY_ATTEMPTS, 10);

async function verifyOTP(otp, otpSessionId) {
  const sessionKey = `otp:session:${otpSessionId}`;
  const rowData = await redis.get(sessionKey);
  console.log("__________________-",rowData)

  if (!rowData) {
    throw new BadRequestError(
      'OTP session expired or invalid',
      'OTP_SESSION_EXPIRED'
    );
  }

  const { hashedOtp, meta } = JSON.parse(rowData);
  const { email } = meta;

  const attemptsKey = `otp_attempts:${otpSessionId}`;

  const attemptsCount = parseInt(
    (await redis.get(attemptsKey)) || '0',
    10
  );

  const MAX_ATTEMPTS = parseInt(
    config.OTP_MAX_VERIFY_ATTEMPTS,
    10
  );

  if (attemptsCount >= MAX_ATTEMPTS) {
    throw new TooManyRequestsError(
      'Too many verification attempts. Please request a new OTP.',
      'OTP_VERIFY_ATTEMPTS_EXCEEDED'
    );
  }

  const hashedInputOtp = hmacFor(email, otp);

  const inputBuffer = Buffer.from(hashedInputOtp, 'hex');
  const storedBuffer = Buffer.from(hashedOtp, 'hex');

  const isValid =
    inputBuffer.length === storedBuffer.length &&
    crypto.timingSafeEqual(inputBuffer, storedBuffer);

  if (!isValid) {
    await redis.incr(attemptsKey);
    await redis.expire(attemptsKey, OTP_TTL);

    return null;
  }

  // OTP verified successfully
  await redis.del(sessionKey, attemptsKey);
  await redis.del(`otp_rate_limit:${email}`);

  return meta;
}

module.exports = { generateOTPandStoreOtp, verifyOTP };



// const MAX_ATTEMPTS = parseInt(
//     config.OTP_MAX_VERIFY_ATTEMPTS,
//     10
// );

// async function verifyOTP(otp, otpSessionId) {

//     // 1. Retrieve OTP session from Redis
//     const rowData = await redis.get(otpSessionId);

//     if (!rowData) {
//         throw new TooManyRequestsError(
//             "OTP session expired or invalid",
//             "OTP_SESSION_EXPIRED"
//         );
//     }

//     // 2. Extract metadata
//     const meta = JSON.parse(rowData);
//     const { hashedOtp, email } = meta;

//     // 3. Check verification attempts
//     const attemptsKey = `otp_attempts:${email}`;

//     const attemptsCount = parseInt(
//         await redis.get(attemptsKey) || "0",
//         10
//     );

//     if (attemptsCount >= MAX_ATTEMPTS) {
//         throw new TooManyRequestsError(
//             "Too many verification attempts. Please request a new OTP.",
//             "OTP_VERIFY_ATTEMPTS_EXCEEDED"
//         );
//     }

//     // 4. Generate HMAC for submitted OTP
//     const hashedInputOtp = hmacFor(email, otp);

//     // 5. Compare hashes safely
//     const inputBuffer = Buffer.from(hashedInputOtp, "hex");
//     const storedBuffer = Buffer.from(hashedOtp, "hex");

//     if (
//         inputBuffer.length !== storedBuffer.length ||
//         !crypto.timingSafeEqual(inputBuffer, storedBuffer)
//     ) {
//         await redis.incr(attemptsKey);
//         await redis.expire(attemptsKey, config.OTP_TTL);

//         return null;
//     }

//     // 6. Delete consumed OTP session and attempt counter
//     await redis.del(otpSessionId, attemptsKey);

//     // 7. Clear OTP rate-limit key
//     await redis.del(`otp:rate:${email}`);

//     return meta;
// }

// module.exports = {
//     generateOTPandStoreOtp,
//     verifyOTP
// };
