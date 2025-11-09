const { Pool } = require('pg');

(async function(){
  const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'Elephant321',
    password: process.env.DB_PASSWORD || 'Elephant321',
    database: process.env.DB_NAME || 'crm',
    port: Number(process.env.DB_PORT) || 5432,
  });

  try {
    const res = await pool.query('SELECT now()');
    console.log('Connection successful, now=', res.rows[0]);
    await pool.end();
    process.exit(0);
  } catch (err) {
    console.error('Connection test failed:');
    console.error(err);
    await pool.end().catch(()=>{});
    process.exit(1);
  }
})();
