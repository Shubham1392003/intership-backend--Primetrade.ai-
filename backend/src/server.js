require('dotenv').config();
const app = require('./app');
const { testConnection } = require('./config/database');
const { runMigrations } = require('./database/migrate');
const logger = require('./utils/logger');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // 1. Verify DB connection
    await testConnection();

    // 2. Run migrations
    await runMigrations();

    // 3. Start HTTP server
    const server = app.listen(PORT, () => {
      logger.info(`🚀 PrimeTrade API running on http://localhost:${PORT}`);
      logger.info(`📚 Swagger docs at   http://localhost:${PORT}/api-docs`);
      logger.info(`🏥 Health check at   http://localhost:${PORT}/api/v1/health`);
      logger.info(`🌍 Environment: ${process.env.NODE_ENV}`);
    });

    // Graceful shutdown
    const shutdown = (signal) => {
      logger.info(`${signal} received — shutting down gracefully`);
      server.close(() => {
        logger.info('HTTP server closed');
        process.exit(0);
      });
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT',  () => shutdown('SIGINT'));

  } catch (err) {
    logger.error('Failed to start server:', err.message);
    process.exit(1);
  }
};

startServer();
