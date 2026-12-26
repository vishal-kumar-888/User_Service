require('dotenv').config();
const { config } = require('./config');
const express = require('express');
const cookieparser = require('cookie-parser');
const helmet = require('helmet');
const {logger} = require('./config/logger');
const { connectDatabase } = require("./config/prisma");
const redisClientSingleton = require('./config/redis');


const authRoutes = require('./routes/auth.route');

const { corsMiddleware } = require('./middleware/cors.middleware');
const errorHandler = require('./middleware/error.middleware');
const {reqLogger} = require('./middleware/req.middleware');
const {auth} = require('./middleware/auth.middleware')

redisClientSingleton.getInstance(); // Initialize Redis client

const app = express();


app.use(helmet());
app.use(corsMiddleware);
app.use(reqLogger);

app.use(cookieparser());
app.use(express.json());
app.use("/api/v1/auth",authRoutes);


app.get("/",(req,res)=>{
    res.send("server is stsrted");
});

app.get("/health",(req,res)=>{
    res.status(200).json({
        message: "ok"
    });
});

app.use(errorHandler);


const startServer = async () => {
    try {
        await connectDatabase();
        const server = app.listen(config.PORT,()=>{
            logger.info(`${config.ServiceName} is running on http://${config.HOST}:${config.PORT}`);

        });
    } catch (error) {
        logger.error("Failed to start server", error);
        process.exit(1);
    }

};

startServer();






