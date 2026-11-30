const express = require('express');
const { z } = require('zod');
const { query } = require('../db');
const validate = require('../middleware/validate');
const { requireAuth, requireRole } = require('../middleware/auth');
const { asyncHandler, notFound, badRequest } = require('../utils/errors');
const { ROLES } = require('../utils/constants');
const { notify } = require('../services/notifications');

const router = express.Router();
router.use(requireAuth, requireRole('admin'));

router.get('/stats', asyncHandler(async (req, res) => {
  const { rows } = await query(`
    SELECT
      (SELECT COUNT(*) FROM users)::int AS users,
      (SELECT COUNT(*) FROM products WHERE is_active)::int AS active_products,
      (SELECT COUNT(*) FROM salons WHERE status = 'approved')::int AS approved_salons,
      (SELECT COUNT(*) FROM salons WHERE status = 'pending')::int AS pending_salons,
      (SELECT COUNT(*) FROM looks)::int AS looks,
      (SELECT COUNT(*) FROM appointments)::int AS appointments,
      (SELECT COUNT(*) FROM recommendation_rules WHERE is_active)::int AS active_rules`);
  res.json({ stats: rows[0] });
}));

router.get('/users', asyncHandler(async (req, res) => {
  const params = [];
  let where = '';
  if (req.query.q) {
    params.push(`%${req.query.q}%`);
    where = 'WHERE name ILIKE $1 OR email ILIKE $1';
  }
  const { rows } = await query(
    `SELECT id, name, email, role, is_active, created_at FROM users ${where} ORDER BY created_at DESC`,
    params,
  );
  res.json({ users: rows });
}));

router.patch(
  '/users/:id(\\d+)',
  validate(z.object({ isActive: z.boolean().optional(), role: z.enum(ROLES).optional() })),
  asyncHandler(async (req, res) => {
    if (Number(req.params.id) === req.user.id) throw badRequest('You cannot change your own account here');
    const { isActive, role } = req.body;
    const { rows } = await query(
      `UPDATE users SET is_active = COALESCE($1, is_active), role = COALESCE($2, role)
       WHERE id = $3 RETURNING id, name, email, role, is_active, created_at`,
      [isActive ?? null, role ?? null, req.params.id],
    );
    if (!rows[0]) throw notFound('User not found');
    res.json({ user: rows[0] });
  }),
);

router.get('/salons', asyncHandler(async (req, res) => {
  const params = [];
  let where = '';
  if (req.query.status) { params.push(String(req.query.status)); where = 'WHERE s.status = $1'; }
  const { rows } = await query(
    `SELECT s.*, u.name AS owner_name, u.email AS owner_email,
            (SELECT COUNT(*) FROM services sv WHERE sv.salon_id = s.id AND sv.is_active)::int AS service_count
       FROM salons s JOIN users u ON u.id = s.owner_id ${where}
      ORDER BY (s.status = 'pending') DESC, s.created_at DESC`,
    params,
  );
  res.json({ salons: rows });
}));

router.patch(
  '/salons/:id(\\d+)/status',
  validate(z.object({ status: z.enum(['pending', 'approved', 'suspended']) })),
  asyncHandler(async (req, res) => {
    const { rows } = await query(
      'UPDATE salons SET status = $1 WHERE id = $2 RETURNING *',
      [req.body.status, req.params.id],
    );
    if (!rows[0]) throw notFound('Salon not found');
    await notify(rows[0].owner_id, `Your salon "${rows[0].name}" is now ${req.body.status}`, '/owner');
    res.json({ salon: rows[0] });
  }),
);

module.exports = router;
