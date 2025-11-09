const { Pool } = require('pg');
require('dotenv').config();

async function setupDatabase() {
  // First connect to postgres database to create crm database
  const adminPool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '1919',
    database: 'postgres', // Connect to default postgres database
    port: Number(process.env.DB_PORT) || 5432,
  });

  try {
    console.log('Testing PostgreSQL connection...');
    await adminPool.query('SELECT 1');
    console.log('✅ PostgreSQL connection successful');

    // Check if crm database exists
    const result = await adminPool.query("SELECT 1 FROM pg_database WHERE datname = 'crm'");
    
    if (result.rows.length === 0) {
      console.log('Creating crm database...');
      await adminPool.query('CREATE DATABASE crm');
      console.log('✅ Database "crm" created successfully');
    } else {
      console.log('✅ Database "crm" already exists');
    }

    await adminPool.end();

    // Now connect to crm database to create tables
    const crmPool = new Pool({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || '1919',
      database: process.env.DB_NAME || 'crm',
      port: Number(process.env.DB_PORT) || 5432,
    });

    console.log('Creating required tables...');
    
    // Create users table
    await crmPool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name TEXT,
        email TEXT UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role TEXT DEFAULT 'user',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create pending_users table
    await crmPool.query(`
      CREATE TABLE IF NOT EXISTS pending_users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(100) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create default admin user
    const bcrypt = require('bcryptjs');
    const adminEmail = 'admin@example.com';
    const adminPassword = 'admin123';
    
    const existingAdmin = await crmPool.query('SELECT id FROM users WHERE email = $1', [adminEmail]);
    if (existingAdmin.rows.length === 0) {
      const hashedPassword = await bcrypt.hash(adminPassword, 10);
      await crmPool.query(
        'INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4)',
        ['Administrator', adminEmail, hashedPassword, 'admin']
      );
      console.log('✅ Default admin user created: admin@example.com / admin123');
    } else {
      console.log('✅ Admin user already exists');
    }

    // Create default regular user
    const userEmail = 'user@example.com';
    const userPassword = 'password123';
    
    const existingUser = await crmPool.query('SELECT id FROM users WHERE email = $1', [userEmail]);
    if (existingUser.rows.length === 0) {
      const hashedUserPassword = await bcrypt.hash(userPassword, 10);
      await crmPool.query(
        'INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4)',
        ['Regular User', userEmail, hashedUserPassword, 'user']
      );
      console.log('✅ Default user created: user@example.com / password123');
    } else {
      console.log('✅ Regular user already exists');
    }

    await crmPool.end();
    console.log('✅ Database setup completed successfully!');
    
  } catch (error) {
    console.error('❌ Database setup failed:', error.message);
    console.error('Please check:');
    console.error('1. PostgreSQL is running');
    console.error('2. Username/password in .env file are correct');
    console.error('3. User has permission to create databases');
    process.exit(1);
  }
}

setupDatabase();