const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { config } = require('../config/index');


const hashToken = (refreshToken) => {
  return crypto.createHash('sha256').update(refreshToken).digest('hex');
};

const generateAccessToken = (userId) => {
  const payload = { id: userId };
  return jwt.sign(payload, config.JWT_ACCESS_SECRET,{
    expiresIn: config.JWT_ACCESS_EXP,
  });
};

const generateRefreshToken = (userId) => {
    const payload = { id: userId,
        jti: crypto.randomUUID()
     };
    return jwt.sign(payload, config.JWT_REFRESH_SECRET, {
        expiresIn: config.JWT_REFRESH_EXPIRATION,
    });
}

const verifyAccessToken = (accesstoken) => {
    return jwt.verify(accesstoken, config.JWT_ACCESS_SECRET);
};

const verifyRefreshToken = (refreshToken) => {
    return jwt.verify(refreshToken, config.JWT_REFRESH_SECRET);
};

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  hashToken
};
