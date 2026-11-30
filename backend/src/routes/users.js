const express = require('express');
const { query } = require('../db');
const { asyncHandler, notFound } = require('../utils/errors');

const router = express.Router();

// Public profile: shows only looks the user chose to share (share_token set).
router.get('/:id(\\d+)/profile', asyncHandler(async (req, res) => {
  const { rows: users } = await query(
    'SELECT id, name, created_at FROM users WHERE id = $1 AND is_active',
    [req.params.id],
  );
  const user = users[0];
  if (!user) throw notFound('User not found');
  const { rows: looks } = await query(
    `SELECT l.id, l.name, l.snapshot_url, l.share_token, l.created_at,
            (SELECT COUNT(*)::int FROM look_items li WHERE li.look_id = l.id) AS item_count
       FROM looks l
      WHERE l.user_id = $1 AND l.share_token IS NOT NULL
      ORDER BY l.created_at DESC LIMIT 60`,
    [user.id],
  );
  res.json({
    profile: { id: user.id, name: user.name, memberSince: user.created_at },
    looks,
  });
}));

module.exports = router;
