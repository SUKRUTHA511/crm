const { execSync } = require('child_process');
const { Pool } = require('pg');

console.log('🔧 PostgreSQL Connection Fixer');
console.log('================================');

// Common PostgreSQL passwords to try
const passwords = ['Elephant321', 'postgres', '1234', 'admin', ''];
const users = ['postgres', 'admin'];

async function tryConnection(user, password) {
  const pool = new Pool({
    host: 'localhost',
    port: 5432,
    user: user,
    password: password,
    database: 'postgres'
  });

  try {
    await pool.query('SELECT 1');
    console.log(`✅ Connected with user: ${user}, password: ${password || 'empty'}`);
    
    // Try to create CRM database
    try {
      await pool.query('CREATE DATABASE crm');
      console.log('✅ CRM database created');
    } catch (err) {
      if (err.code === '42P04') {
        console.log('✅ CRM database already exists');
      } else {
        console.log('❌ Failed to create CRM database:', err.message);
      }
    }
    
    await pool.end();
    return { user, password };
  } catch (err) {
    await pool.end();
    return null;
  }
}

async function findWorkingCredentials() {
  for (const user of users) {
    for (const password of passwords) {
      const result = await tryConnection(user, password);
      if (result) return result;
    }
  }
  return null;
}

async function main() {
  const credentials = await findWorkingCredentials();
  
  if (credentials) {
    console.log('\n🎉 Working credentials found!');
    console.log(`User: ${credentials.user}`);
    console.log(`Password: ${credentials.password || 'empty'}`);
    
    // Update .env file
    const fs = require('fs');
    const envContent = `# Database Configuration
DB_HOST=localhost
DB_USER=${credentials.user}
DB_PASSWORD=${credentials.password}
DB_NAME=crm
DB_PORT=5432

# Server Configuration
PORT=5000
NODE_ENV=development

# Admin Configuration
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=admin123`;
    
    fs.writeFileSync('.env', envContent);
    console.log('✅ .env file updated');
    
    // Test with CRM database
    const crmPool = new Pool({
      host: 'localhost',
      port: 5432,
      user: credentials.user,
      password: credentials.password,
      database: 'crm'
    });
    
    try {
      await crmPool.query('SELECT 1');
      console.log('✅ CRM database connection verified');
      await crmPool.end();
    } catch (err) {
      console.log('❌ CRM database connection failed:', err.message);
      await crmPool.end();
    }
    
  } else {
    console.log('\n❌ No working credentials found');
    console.log('Please check your PostgreSQL installation and try manually:');
    console.log('1. Open pgAdmin or psql');
    console.log('2. Connect with your known credentials');
    console.log('3. Create database: CREATE DATABASE crm;');
    console.log('4. Update .env file with correct credentials');
  }
}

main().catch(console.error);