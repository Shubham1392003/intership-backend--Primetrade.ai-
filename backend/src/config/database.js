const { newDb } = require('pg-mem');
const logger = require('../utils/logger');
const fs = require('fs');
const path = require('path');
const { v4 } = require('uuid');

const memDb = newDb();

memDb.public.registerFunction({
  name: 'uuid_generate_v4',
  args: [],
  returns: 'uuid',
  impure: true,
  implementation: () => v4()
});

memDb.public.registerFunction({
  name: 'now',
  args: [],
  returns: 'timestamp',
  implementation: () => new Date()
});

// Seed DB mapping
const schemaPath = path.join(__dirname, '../database/schema.pgmem.sql');
const sql = fs.readFileSync(schemaPath, 'utf8');
memDb.public.none(sql);

const pgAdapter = memDb.adapters.createPg();
const Pool = pgAdapter.Pool;
const pool = new Pool();

const query = (text, params) => pool.query(text, params);
const getClient = () => pool.connect();

const testConnection = async () => {
  try {
    logger.info(`✅ PostgreSQL (pg-mem) connected — DB In-Memory`);
  } catch (err) {
    logger.error('❌ PostgreSQL connection failed:', err.message);
    throw err;
  }
};

module.exports = { query, getClient, testConnection, pool };
