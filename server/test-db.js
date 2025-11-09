const { Pool } = require('pg');
require('dotenv').config();

const db = new Pool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'Elephant321',
  database: process.env.DB_NAME || 'crm',
  port: Number(process.env.DB_PORT) || 5432,
});

async function testConnection() {
  try {
    console.log('Testing PostgreSQL connection...');
    const result = await db.query('SELECT NOW() as current_time, version() as version');
    console.log('✅ Connection successful!');
    console.log('Current time:', result.rows[0].current_time);
    console.log('PostgreSQL version:', result.rows[0].version);
    
    // Test if CRM database exists
    const dbCheck = await db.query('SELECT current_database()');
    console.log('Connected to database:', dbCheck.rows[0].current_database);
    
  } catch (error) {
    console.error('❌ Connection failed:', error.message);
    
    if (error.code === 'ECONNREFUSED') {
      console.error('PostgreSQL server is not running or not accessible');
    } else if (error.code === '28P01') {
      console.error('Authentication failed - check username/password');
    } else if (error.code === '3D000') {
      console.error('Database does not exist - check database name');
    }
  } finally {
    await db.end();
  }
}

testConnection();