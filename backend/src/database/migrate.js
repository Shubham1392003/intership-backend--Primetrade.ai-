const logger = require('../utils/logger');

const runMigrations = async () => {
  logger.info('✅ Database migrations already handled by pg-mem initialization');
};

module.exports = { runMigrations };
