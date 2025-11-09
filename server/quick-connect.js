const { Pool } = require('pg');

// Try different common PostgreSQL setups
const configs = [
  { user: 'postgres', password: 'Elephant321', database: 'postgres' },
  { user: 'postgres', password: 'postgres', database: 'postgres' },
  { user: 'postgres', password: '', database: 'postgres' },
  { user: '1919', password: 'Elephant321', database: 'postgres' },
  { user: '1919', password: '1919', database: 'postgres' }
];

async function findWorkingConnection() {
  for (const config of configs) {
    const pool = new Pool({
      host: 'localhost',
      port: 5432,
      ...config
    });
    
    try {
      await pool.query('SELECT 1');
      console.log(`✅ Connected with user: ${config.user}, password: ${config.password || 'empty'}`);
      
      // Check if crm database exists
      const dbResult = await pool.query("SELECT 1 FROM pg_database WHERE datname = 'crm'");
      if (dbResult.rows.length > 0) {
        console.log('✅ CRM database exists');
      } else {
        console.log('❌ CRM database does not exist - creating it...');
        await pool.query('CREATE DATABASE crm');
        console.log('✅ CRM database created');
      }
      
      await pool.end();
      return config;
    } catch (err) {
      await pool.end();
      console.log(`❌ Failed with user: ${config.user} - ${err.message}`);
    }
  }
  return null;
}

findWorkingConnection().then(config => {
  if (config) {
    console.log('\n🎉 Working configuration found!');
    console.log(`Update your .env file with:`);
    console.log(`DB_USER=${config.user}`);
    console.log(`DB_PASSWORD=${config.password}`);
    console.log(`DB_NAME=crm`);
  } else {
    console.log('\n❌ No working configuration found');
  }
});