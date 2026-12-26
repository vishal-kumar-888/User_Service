const { verifyAccessToken } = require('../utils/auth');
const { UnauthorizedError } = require('../utils/error');

function requireAuth(req, res, next) {
    const authHeader = req.headers.authorization;
    const bearerToken = authHeader?.startsWith('Bearer ')
        ? authHeader.split(' ')[1]
        : null;
    const token = bearerToken || req.cookies?.accessToken;

    if (!token) {
        return next(new UnauthorizedError('Access token missing'));
    }

    try {
        req.user = verifyAccessToken(token);
        return next();
    } catch (err) {
        return next(new UnauthorizedError('Invalid or expired token'));
    }
}

module.exports = { requireAuth };