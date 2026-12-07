const Redis = require('ioredis');
const { config } = require('./index');
const { logger } = require('./logger');

class RedisClientSingleton {
    static instance = null;
    static isConnected = false;

    constructor() {
        // Prevent direct instantiation
    }

    static getInstance() {
        if (!RedisClientSingleton.instance) {
            RedisClientSingleton.instance = new Redis(config.REDIS_URL, {
                retryStrategy: (times) => {
                    const delay = Math.min(times * 50, 2000);
                    return delay;
                },
                maxRetriesPerRequest: 3,
            });

            RedisClientSingleton.setupEventListeners();
        }

        return RedisClientSingleton.instance;
    }

    static setupEventListeners() {
        const client = RedisClientSingleton.instance;

        client.on('connect', () => {
            RedisClientSingleton.isConnected = true;
            logger.info('Connected to Redis');
        });

        client.on('error', (err) => {
            RedisClientSingleton.isConnected = false;
            logger.error('Redis Client Error', err);
        });

        client.on('reconnecting', () => {
            logger.warn('Reconnecting to Redis...');
        });
    }
}

module.exports = RedisClientSingleton;
