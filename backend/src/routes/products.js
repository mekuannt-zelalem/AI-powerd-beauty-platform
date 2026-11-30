const express = require('express');
const { z } = require('zod');
const { query } = require('../db');
const validate = require('../middleware/validate');
const { optionalAuth, requireAuth, requireRole } = require('../middleware/auth');
const { asyncHandler, notFound } = require('../utils/errors');
const { PRODUCT_CATEGORIES } = require('../utils/constants');

const router = express.Router();

const listSchema = z.object({
  q: z.string().trim().max(100).optional(),
  category: z.enum(PRODUCT_CATEGORIES).optional(),
  includeInactive: z.enum(['true', 'false']).optional(),
});

router.get('/', optionalAuth, validate(listSchema, 'query'), asyncHandler(async (req, res) => {
  const { q, category, includeInactive } = req.validatedQuery;
  const where = [];
  const params = [];
  const showInactive = includeInactive === 'true' && req.user?.role === 'admin';
  if (!showInactive) where.push('is_active');
  if (category) { params.push(category); where.push(`category = $${params.length}`); }
  if (q) {
    params.push(`%${q}%`);
    where.push(`(name ILIKE $${params.length} OR brand ILIKE $${params.length} OR shade_name ILIKE $${params.length})`);
  }
  const { rows } = await query(
    `SELECT * FROM products ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
     ORDER BY category, name`,
    params,
  );
  res.json({ products: rows });
}));

router.get('/:id(\\d+)', asyncHandler(async (req, res) => {
  const { rows } = await query('SELECT * FROM products WHERE id = $1', [req.params.id]);
  if (!rows[0]) throw notFound('Product not found');
  res.json({ product: rows[0] });
}));

const productSchema = z.object({
  name: z.string().trim().min(2).max(150),
  category: z.enum(PRODUCT_CATEGORIES),
  brand: z.string().trim().max(100).optional().nullable(),
  shadeName: z.string().trim().max(100).optional().nullable(),
  shadeHex: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Must be a hex color like #AA3355'),
  style: z.string().trim().max(40).optional().nullable(),
  imageUrl: z.string().url().optional().nullable().or(z.literal('')),
  assetUrl: z.string().url().optional().nullable().or(z.literal('')),
  price: z.coerce.number().min(0).optional().nullable(),
  description: z.string().max(2000).optional().nullable(),
  isActive: z.boolean().optional(),
});

const cols = {
  name: 'name',
  category: 'category',
  brand: 'brand',
  shadeName: 'shade_name',
  shadeHex: 'shade_hex',
  style: 'style',
  imageUrl: 'image_url',
  assetUrl: 'asset_url',
  price: 'price',
  description: 'description',
  isActive: 'is_active',
};

router.post(
  '/',
  requireAuth,
  requireRole('admin'),
  validate(productSchema),
  asyncHandler(async (req, res) => {
    const keys = Object.keys(req.body).filter((k) => req.body[k] !== undefined);
    const values = keys.map((k) => (req.body[k] === '' ? null : req.body[k]));
    const { rows } = await query(
      `INSERT INTO products (${keys.map((k) => cols[k]).join(', ')})
       VALUES (${keys.map((_, i) => `$${i + 1}`).join(', ')}) RETURNING *`,
      values,
    );
    res.status(201).json({ product: rows[0] });
  }),
);

router.put(
  '/:id(\\d+)',
  requireAuth,
  requireRole('admin'),
  validate(productSchema.partial()),
  asyncHandler(async (req, res) => {
    const keys = Object.keys(req.body).filter((k) => req.body[k] !== undefined);
    if (!keys.length) {
      const { rows } = await query('SELECT * FROM products WHERE id = $1', [req.params.id]);
      if (!rows[0]) throw notFound('Product not found');
      return res.json({ product: rows[0] });
    }
    const values = keys.map((k) => (req.body[k] === '' ? null : req.body[k]));
    values.push(req.params.id);
    const { rows } = await query(
      `UPDATE products SET ${keys.map((k, i) => `${cols[k]} = $${i + 1}`).join(', ')}
       WHERE id = $${values.length} RETURNING *`,
      values,
    );
    if (!rows[0]) throw notFound('Product not found');
    return res.json({ product: rows[0] });
  }),
);

router.delete('/:id(\\d+)', requireAuth, requireRole('admin'), asyncHandler(async (req, res) => {
  // Soft delete (deactivate) so saved looks referencing the product remain valid (FR-19).
  const { rows } = await query(
    'UPDATE products SET is_active = FALSE WHERE id = $1 RETURNING *',
    [req.params.id],
  );
  if (!rows[0]) throw notFound('Product not found');
  res.json({ product: rows[0] });
}));

module.exports = router;
