const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL, // prefer DATABASE_URL if set
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '1919',
  database: process.env.DB_NAME || 'crm',
  port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 5432,
  // ssl: { rejectUnauthorized: false } // enable for some hosted DBs
});

module.exports = pool;