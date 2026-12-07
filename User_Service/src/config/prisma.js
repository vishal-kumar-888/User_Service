// const { PrismaClient } = require("@prisma/client");
// const { PrismaPg } = require("@prisma/adapter-pg");
// const { config } = require('./index');

// const connectionString = config.DATABASE_URL || "postgresql://admin:postgrespassword@localhost:5432/postgres";

// const globalForPrisma = global;

// if (!globalForPrisma.prisma) {
//   const adapter = new PrismaPg({ connectionString });
//   globalForPrisma.prisma = new PrismaClient({
//     adapter,
//     log: ["query", "info", "warn", "error"],
//   });
// }


const { PrismaClient } = require("@prisma/client");
const { PrismaPg } = require("@prisma/adapter-pg");
const { config } = require("./index");
const { logger } = require("./logger");

const connectionString = config.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is missing");
}

const globalForPrisma = global;

if (!globalForPrisma.prisma) {
  const adapter = new PrismaPg({ connectionString });

  globalForPrisma.prisma = new PrismaClient({
    adapter,
    log: ["warn", "error"],
  });
}

const prisma = globalForPrisma.prisma;

async function connectDatabase() {
  try {
    await prisma.$connect();

    // Verify that PostgreSQL can execute a query
    await prisma.$queryRaw`SELECT 1`;

    logger.info("PostgreSQL database connected successfully");
  } catch (error) {
    logger.error("PostgreSQL database connection failed", {
      error: error.message,
    });

    throw error;
  }
}

module.exports = {
  prisma,
  connectDatabase,
};



