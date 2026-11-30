const fs = require('fs');
const path = require('path');
const { pool } = require('./index');

const TABLES = [
  'notifications', 'appointments', 'reviews', 'portfolio_images', 'services', 'salons',
  'recommendation_rules', 'collection_looks', 'collections', 'look_items', 'looks',
  'products', 'face_analyses', 'users',
];

async function migrate({ reset = false } = {}) {
  if (reset) {
    await pool.query(`DROP TABLE IF EXISTS ${TABLES.join(', ')} CASCADE`);
  }
  const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  await pool.query(sql);
}

if (require.main === module) {
  migrate({ reset: process.argv.includes('--reset') })
    .then(() => {
      console.log('Database migrated');
      return pool.end();
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = { migrate };
