const crypto = require('crypto');
const express = require('express');
const { z } = require('zod');
const { query, withTransaction } = require('../db');
const validate = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');
const { asyncHandler, notFound, badRequest } = require('../utils/errors');
const { FACE_SHAPES, SKIN_TONES } = require('../utils/constants');

const router = express.Router();

const LOOK_SELECT = `
  SELECT l.*,
         COALESCE(json_agg(json_build_object(
           'productId', li.product_id, 'shadeHex', li.shade_hex, 'intensity', li.intensity,
           'name', p.name, 'category', p.category, 'style', p.style, 'brand', p.brand,
           'shadeName', p.shade_name, 'isActive', p.is_active
         ) ORDER BY p.category) FILTER (WHERE li.id IS NOT NULL), '[]') AS items,
         COALESCE((SELECT json_agg(cl.collection_id) FROM collection_looks cl WHERE cl.look_id = l.id), '[]')
           AS collection_ids
    FROM looks l
    LEFT JOIN look_items li ON li.look_id = l.id
    LEFT JOIN products p ON p.id = li.product_id`;

async function getLook(where, params) {
  const { rows } = await query(`${LOOK_SELECT} WHERE ${where} GROUP BY l.id`, params);
  return rows[0];
}

// Public: view a shared look by its token (FR-17). Returns no owner details except first name.
router.get('/shared/:token', asyncHandler(async (req, res) => {
  const look = await getLook('l.share_token = $1', [req.params.token]);
  if (!look) throw notFound('Shared look not found');
  const owner = await query('SELECT id, name FROM users WHERE id = $1', [look.user_id]);
  const { user_id: _u, ...rest } = look;
  res.json({
    look: {
      ...rest,
      ownerName: owner.rows[0]?.name.split(' ')[0],
      ownerId: owner.rows[0]?.id ?? null,
    },
  });
}));

router.use(requireAuth);

const itemSchema = z.object({
  productId: z.number().int().positive(),
  shadeHex: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  intensity: z.number().min(0).max(1).default(0.7),
});

const lookSchema = z.object({
  name: z.string().trim().min(1).max(120),
  faceShape: z.enum(FACE_SHAPES).nullable().optional(),
  skinTone: z.enum(SKIN_TONES).nullable().optional(),
  snapshotUrl: z.string().url().nullable().optional(),
  items: z.array(itemSchema).min(1, 'Apply at least one product before saving').max(20),
  collectionId: z.number().int().positive().nullable().optional(),
  newCollectionName: z.string().trim().min(1).max(120).optional(),
});

async function assertProductsExist(client, items) {
  const ids = [...new Set(items.map((i) => i.productId))];
  const { rows } = await client.query('SELECT id FROM products WHERE id = ANY($1::int[])', [ids]);
  if (rows.length !== ids.length) throw badRequest('One or more products do not exist');
}

router.get('/', asyncHandler(async (req, res) => {
  const params = [req.user.id];
  let where = 'l.user_id = $1';
  if (req.query.collectionId) {
    params.push(Number(req.query.collectionId));
    where += ' AND EXISTS (SELECT 1 FROM collection_looks cl WHERE cl.look_id = l.id AND cl.collection_id = $2)';
  }
  const { rows } = await query(
    `${LOOK_SELECT} WHERE ${where} GROUP BY l.id ORDER BY l.created_at DESC`,
    params,
  );
  res.json({ looks: rows });
}));

router.get('/:id(\\d+)', asyncHandler(async (req, res) => {
  const look = await getLook('l.id = $1 AND l.user_id = $2', [req.params.id, req.user.id]);
  if (!look) throw notFound('Look not found');
  res.json({ look });
}));

router.post('/', validate(lookSchema), asyncHandler(async (req, res) => {
  const {
    name, faceShape, skinTone, snapshotUrl, items, collectionId, newCollectionName,
  } = req.body;
  const lookId = await withTransaction(async (client) => {
    await assertProductsExist(client, items);
    const { rows } = await client.query(
      `INSERT INTO looks (user_id, name, face_shape, skin_tone, snapshot_url)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [req.user.id, name, faceShape ?? null, skinTone ?? null, snapshotUrl ?? null],
    );
    const { id } = rows[0];
    // eslint-disable-next-line no-restricted-syntax
    for (const item of items) {
      // eslint-disable-next-line no-await-in-loop
      await client.query(
        `INSERT INTO look_items (look_id, product_id, shade_hex, intensity) VALUES ($1, $2, $3, $4)
         ON CONFLICT (look_id, product_id) DO UPDATE SET shade_hex = EXCLUDED.shade_hex, intensity = EXCLUDED.intensity`,
        [id, item.productId, item.shadeHex, item.intensity],
      );
    }
    let targetCollection = collectionId;
    if (newCollectionName) {
      const c = await client.query(
        `INSERT INTO collections (user_id, name) VALUES ($1, $2)
         ON CONFLICT (user_id, name) DO UPDATE SET name = EXCLUDED.name RETURNING id`,
        [req.user.id, newCollectionName],
      );
      targetCollection = c.rows[0].id;
    }
    if (targetCollection) {
      const own = await client.query(
        'SELECT 1 FROM collections WHERE id = $1 AND user_id = $2',
        [targetCollection, req.user.id],
      );
      if (!own.rowCount) throw notFound('Collection not found');
      await client.query(
        'INSERT INTO collection_looks (collection_id, look_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
        [targetCollection, id],
      );
    }
    return id;
  });
  res.status(201).json({ look: await getLook('l.id = $1', [lookId]) });
}));

router.put(
  '/:id(\\d+)',
  validate(lookSchema.pick({ name: true, items: true }).partial()),
  asyncHandler(async (req, res) => {
    await withTransaction(async (client) => {
      const own = await client.query(
        'SELECT 1 FROM looks WHERE id = $1 AND user_id = $2',
        [req.params.id, req.user.id],
      );
      if (!own.rowCount) throw notFound('Look not found');
      if (req.body.name) {
        await client.query('UPDATE looks SET name = $1, updated_at = NOW() WHERE id = $2', [req.body.name, req.params.id]);
      }
      if (req.body.items) {
        await assertProductsExist(client, req.body.items);
        await client.query('DELETE FROM look_items WHERE look_id = $1', [req.params.id]);
        // eslint-disable-next-line no-restricted-syntax
        for (const item of req.body.items) {
          // eslint-disable-next-line no-await-in-loop
          await client.query(
            'INSERT INTO look_items (look_id, product_id, shade_hex, intensity) VALUES ($1, $2, $3, $4)',
            [req.params.id, item.productId, item.shadeHex, item.intensity],
          );
        }
        await client.query('UPDATE looks SET updated_at = NOW() WHERE id = $1', [req.params.id]);
      }
    });
    res.json({ look: await getLook('l.id = $1', [req.params.id]) });
  }),
);

router.delete('/:id(\\d+)', asyncHandler(async (req, res) => {
  const { rowCount } = await query('DELETE FROM looks WHERE id = $1 AND user_id = $2', [req.params.id, req.user.id]);
  if (!rowCount) throw notFound('Look not found');
  res.status(204).end();
}));

router.post('/:id(\\d+)/share', asyncHandler(async (req, res) => {
  const token = crypto.randomBytes(12).toString('base64url');
  const { rows } = await query(
    `UPDATE looks SET share_token = COALESCE(share_token, $1) WHERE id = $2 AND user_id = $3
     RETURNING share_token`,
    [token, req.params.id, req.user.id],
  );
  if (!rows[0]) throw notFound('Look not found');
  res.json({ shareToken: rows[0].share_token });
}));

router.delete('/:id(\\d+)/share', asyncHandler(async (req, res) => {
  const { rowCount } = await query(
    'UPDATE looks SET share_token = NULL WHERE id = $1 AND user_id = $2',
    [req.params.id, req.user.id],
  );
  if (!rowCount) throw notFound('Look not found');
  res.status(204).end();
}));

module.exports = router;
