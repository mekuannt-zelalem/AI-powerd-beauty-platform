const { query } = require('../db');

async function notify(userId, message, link = null, db = { query }) {
  await db.query(
    'INSERT INTO notifications (user_id, message, link) VALUES ($1, $2, $3)',
    [userId, message, link],
  );
}

module.exports = { notify };
