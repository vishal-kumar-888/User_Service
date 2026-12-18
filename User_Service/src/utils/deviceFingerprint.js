const crypto = require('crypto');

function getDiverFingerprint(req) {
    const userAgent = req.headers['user-agent'] || '';
    const acceptLanguage = req.headers['accept-language'] || '';
    const ipAddress = req.ip || req.connection.remoteAddress || '';

    const raw = `${userAgent}|${ipAddress}|${acceptLanguage}`;
    return crypto
    .createHash("sha256")
    .update(raw)
    .digest('hex');
}

module.exports = { getDiverFingerprint};