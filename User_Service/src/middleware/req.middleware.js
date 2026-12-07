const {logger} = require('../config/logger');

const reqLogger = (req, res, next) => {
    // logger.info(`Incoming request: ${req.method} ${req.url}`);
    // next();

    // logger.debug(`[${req.method}] ${req.originalUrl} - ${JSON.stringify(req.body)}`);

    logger.debug(`[${req.method}] ${req.originalUrl}}`);
    const startTime = Date.now();

    res.on('finish', () => {
        const duration = Date.now() - startTime;
        logger.info(`[${req.method}] ${req.originalUrl} - ${res.statusCode} - ${duration}ms`);
    });
    next();
};

module.exports = { reqLogger };