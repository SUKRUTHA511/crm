const { Pool } = require('pg');

const db = new Pool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'password',
  database: process.env.DB_NAME || 'mydatabase',
  port: process.env.DB_PORT || 5432,
});

module.exports = {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
  db,
};
