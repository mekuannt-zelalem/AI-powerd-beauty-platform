const express = require('express');
const { z } = require('zod');
const { query } = require('../db');
const validate = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');
const { asyncHandler, notFound } = require('../utils/errors');

const router = express.Router();
router.use(requireAuth);

const nameSchema = z.object({ name: z.string().trim().min(1).max(120) });

async function ownCollection(id, userId) {
  const { rows } = await query('SELECT * FROM collections WHERE id = $1 AND user_id = $2', [id, userId]);
  if (!rows[0]) throw notFound('Collection not found');
  return rows[0];
}

router.get('/', asyncHandler(async (req, res) => {
  const { rows } = await query(
    `SELECT c.*, COUNT(cl.look_id)::int AS look_count
       FROM collections c LEFT JOIN collection_looks cl ON cl.collection_id = c.id
      WHERE c.user_id = $1 GROUP BY c.id ORDER BY c.name`,
    [req.user.id],
  );
  res.json({ collections: rows });
}));

router.post('/', validate(nameSchema), asyncHandler(async (req, res) => {
  const { rows } = await query(
    'INSERT INTO collections (user_id, name) VALUES ($1, $2) RETURNING *',
    [req.user.id, req.body.name],
  );
  res.status(201).json({ collection: { ...rows[0], look_count: 0 } });
}));

router.put('/:id(\\d+)', validate(nameSchema), asyncHandler(async (req, res) => {
  await ownCollection(req.params.id, req.user.id);
  const { rows } = await query('UPDATE collections SET name = $1 WHERE id = $2 RETURNING *', [req.body.name, req.params.id]);
  res.json({ collection: rows[0] });
}));

router.delete('/:id(\\d+)', asyncHandler(async (req, res) => {
  await ownCollection(req.params.id, req.user.id);
  await query('DELETE FROM collections WHERE id = $1', [req.params.id]);
  res.status(204).end();
}));

router.post(
  '/:id(\\d+)/looks',
  validate(z.object({ lookId: z.number().int().positive() })),
  asyncHandler(async (req, res) => {
    await ownCollection(req.params.id, req.user.id);
    const look = await query('SELECT 1 FROM looks WHERE id = $1 AND user_id = $2', [req.body.lookId, req.user.id]);
    if (!look.rowCount) throw notFound('Look not found');
    await query(
      'INSERT INTO collection_looks (collection_id, look_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [req.params.id, req.body.lookId],
    );
    res.status(201).json({ message: 'Look added to collection' });
  }),
);

router.delete('/:id(\\d+)/looks/:lookId(\\d+)', asyncHandler(async (req, res) => {
  await ownCollection(req.params.id, req.user.id);
  await query('DELETE FROM collection_looks WHERE collection_id = $1 AND look_id = $2', [req.params.id, req.params.lookId]);
  res.status(204).end();
}));

module.exports = router;
