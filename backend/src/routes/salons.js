const express = require('express');
const { z } = require('zod');
const { query } = require('../db');
const validate = require('../middleware/validate');
const { optionalAuth, requireAuth, requireRole } = require('../middleware/auth');
const {
  asyncHandler, notFound, forbidden,
} = require('../utils/errors');
const { SERVICE_TYPES } = require('../utils/constants');
const { notify } = require('../services/notifications');

const router = express.Router();

const listSchema = z.object({
  q: z.string().trim().max(100).optional(),
  serviceType: z.enum(SERVICE_TYPES).optional(),
  area: z.string().trim().max(100).optional(),
  city: z.string().trim().max(100).optional(),
});

// Public salon directory: approved salons only (FR-21).
router.get('/', validate(listSchema, 'query'), asyncHandler(async (req, res) => {
  const {
    q, serviceType, area, city,
  } = req.validatedQuery;
  const params = [];
  const where = ["s.status = 'approved'"];
  if (q) {
    params.push(`%${q}%`);
    where.push(`(s.name ILIKE $${params.length} OR s.description ILIKE $${params.length}
      OR EXISTS (SELECT 1 FROM services sv WHERE sv.salon_id = s.id AND sv.is_active AND sv.name ILIKE $${params.length}))`);
  }
  if (serviceType) {
    params.push(serviceType);
    where.push(`EXISTS (SELECT 1 FROM services sv WHERE sv.salon_id = s.id AND sv.is_active AND sv.type = $${params.length})`);
  }
  if (area) { params.push(`%${area}%`); where.push(`s.area ILIKE $${params.length}`); }
  if (city) { params.push(`%${city}%`); where.push(`s.city ILIKE $${params.length}`); }
  const { rows } = await query(
    `SELECT s.id, s.name, s.description, s.area, s.city, s.cover_url, s.address,
            MIN(sv.price) AS starting_price,
            COALESCE(array_agg(DISTINCT sv.type) FILTER (WHERE sv.id IS NOT NULL), '{}') AS service_types,
            COUNT(DISTINCT sv.id)::int AS service_count
       FROM salons s LEFT JOIN services sv ON sv.salon_id = s.id AND sv.is_active
      WHERE ${where.join(' AND ')}
      GROUP BY s.id ORDER BY s.name`,
    params,
  );
  res.json({ salons: rows });
}));

router.get('/areas', asyncHandler(async (req, res) => {
  const { rows } = await query(
    "SELECT DISTINCT area FROM salons WHERE status = 'approved' AND area IS NOT NULL ORDER BY area",
  );
  res.json({ areas: rows.map((r) => r.area) });
}));

// Owner: salons owned by the current user (any status).
router.get('/mine', requireAuth, requireRole('salon_owner', 'admin'), asyncHandler(async (req, res) => {
  const { rows } = await query('SELECT * FROM salons WHERE owner_id = $1 ORDER BY created_at', [req.user.id]);
  res.json({ salons: rows });
}));

async function loadSalonForEdit(id, user) {
  const { rows } = await query('SELECT * FROM salons WHERE id = $1', [id]);
  const salon = rows[0];
  if (!salon) throw notFound('Salon not found');
  if (user.role !== 'admin' && salon.owner_id !== user.id) throw forbidden();
  return salon;
}

router.get('/:id(\\d+)', optionalAuth, asyncHandler(async (req, res) => {
  const { rows } = await query('SELECT * FROM salons WHERE id = $1', [req.params.id]);
  const salon = rows[0];
  const canSeeHidden = req.user && (req.user.role === 'admin' || req.user.id === salon?.owner_id);
  if (!salon || (salon.status !== 'approved' && !canSeeHidden)) throw notFound('Salon not found');
  const [services, portfolio] = await Promise.all([
    query(
      `SELECT * FROM services WHERE salon_id = $1 ${canSeeHidden ? '' : 'AND is_active'} ORDER BY type, price`,
      [salon.id],
    ),
    query('SELECT * FROM portfolio_images WHERE salon_id = $1 ORDER BY created_at DESC', [salon.id]),
  ]);
  res.json({ salon: { ...salon, services: services.rows, portfolio: portfolio.rows } });
}));

const salonSchema = z.object({
  name: z.string().trim().min(2).max(150),
  description: z.string().max(3000).nullable().optional(),
  address: z.string().max(255).nullable().optional(),
  area: z.string().max(100).nullable().optional(),
  city: z.string().max(100).optional(),
  phone: z.string().max(30).nullable().optional(),
  email: z.string().email().nullable().optional().or(z.literal('')),
  coverUrl: z.string().url().nullable().optional().or(z.literal('')),
  openingHours: z.string().max(150).nullable().optional(),
});
const salonCols = {
  name: 'name',
  description: 'description',
  address: 'address',
  area: 'area',
  city: 'city',
  phone: 'phone',
  email: 'email',
  coverUrl: 'cover_url',
  openingHours: 'opening_hours',
};

router.post(
  '/',
  requireAuth,
  requireRole('salon_owner'),
  validate(salonSchema),
  asyncHandler(async (req, res) => {
    const keys = Object.keys(req.body).filter((k) => req.body[k] !== undefined);
    const values = keys.map((k) => (req.body[k] === '' ? null : req.body[k]));
    values.push(req.user.id);
    const { rows } = await query(
      `INSERT INTO salons (${keys.map((k) => salonCols[k]).join(', ')}, owner_id)
       VALUES (${keys.map((_, i) => `$${i + 1}`).join(', ')}, $${values.length}) RETURNING *`,
      values,
    );
    const admins = await query("SELECT id FROM users WHERE role = 'admin' AND is_active");
    await Promise.all(admins.rows.map((a) => notify(a.id, `New salon "${rows[0].name}" is waiting for approval`, '/admin')));
    res.status(201).json({ salon: rows[0] });
  }),
);

router.put(
  '/:id(\\d+)',
  requireAuth,
  requireRole('salon_owner', 'admin'),
  validate(salonSchema.partial()),
  asyncHandler(async (req, res) => {
    await loadSalonForEdit(req.params.id, req.user);
    const keys = Object.keys(req.body).filter((k) => req.body[k] !== undefined);
    if (!keys.length) return res.json({ salon: await loadSalonForEdit(req.params.id, req.user) });
    const values = keys.map((k) => (req.body[k] === '' ? null : req.body[k]));
    values.push(req.params.id);
    const { rows } = await query(
      `UPDATE salons SET ${keys.map((k, i) => `${salonCols[k]} = $${i + 1}`).join(', ')}
       WHERE id = $${values.length} RETURNING *`,
      values,
    );
    return res.json({ salon: rows[0] });
  }),
);

// ----- Services (FR-23) -----
const serviceSchema = z.object({
  name: z.string().trim().min(2).max(150),
  type: z.enum(SERVICE_TYPES),
  price: z.coerce.number().min(0),
  durationMin: z.coerce.number().int().min(5).max(720).optional(),
  description: z.string().max(1000).nullable().optional(),
  isActive: z.boolean().optional(),
});
const serviceCols = {
  name: 'name', type: 'type', price: 'price', durationMin: 'duration_min', description: 'description', isActive: 'is_active',
};

router.post(
  '/:id(\\d+)/services',
  requireAuth,
  requireRole('salon_owner', 'admin'),
  validate(serviceSchema),
  asyncHandler(async (req, res) => {
    await loadSalonForEdit(req.params.id, req.user);
    const keys = Object.keys(req.body).filter((k) => req.body[k] !== undefined);
    const values = keys.map((k) => req.body[k]);
    values.push(req.params.id);
    const { rows } = await query(
      `INSERT INTO services (${keys.map((k) => serviceCols[k]).join(', ')}, salon_id)
       VALUES (${keys.map((_, i) => `$${i + 1}`).join(', ')}, $${values.length}) RETURNING *`,
      values,
    );
    res.status(201).json({ service: rows[0] });
  }),
);

router.put(
  '/:id(\\d+)/services/:serviceId(\\d+)',
  requireAuth,
  requireRole('salon_owner', 'admin'),
  validate(serviceSchema.partial()),
  asyncHandler(async (req, res) => {
    await loadSalonForEdit(req.params.id, req.user);
    const keys = Object.keys(req.body).filter((k) => req.body[k] !== undefined);
    const values = keys.map((k) => req.body[k]);
    values.push(req.params.serviceId, req.params.id);
    const { rows } = await query(
      `UPDATE services SET ${keys.map((k, i) => `${serviceCols[k]} = $${i + 1}`).join(', ') || 'id = id'}
       WHERE id = $${values.length - 1} AND salon_id = $${values.length} RETURNING *`,
      values,
    );
    if (!rows[0]) throw notFound('Service not found');
    res.json({ service: rows[0] });
  }),
);

router.delete(
  '/:id(\\d+)/services/:serviceId(\\d+)',
  requireAuth,
  requireRole('salon_owner', 'admin'),
  asyncHandler(async (req, res) => {
    await loadSalonForEdit(req.params.id, req.user);
    // Deactivate instead of deleting so past appointments keep their service.
    const { rowCount } = await query(
      'UPDATE services SET is_active = FALSE WHERE id = $1 AND salon_id = $2',
      [req.params.serviceId, req.params.id],
    );
    if (!rowCount) throw notFound('Service not found');
    res.status(204).end();
  }),
);

// ----- Portfolio (FR-23) -----
router.post(
  '/:id(\\d+)/portfolio',
  requireAuth,
  requireRole('salon_owner', 'admin'),
  validate(z.object({ url: z.string().url(), caption: z.string().max(200).nullable().optional() })),
  asyncHandler(async (req, res) => {
    await loadSalonForEdit(req.params.id, req.user);
    const { rows } = await query(
      'INSERT INTO portfolio_images (salon_id, url, caption) VALUES ($1, $2, $3) RETURNING *',
      [req.params.id, req.body.url, req.body.caption ?? null],
    );
    res.status(201).json({ image: rows[0] });
  }),
);

router.delete(
  '/:id(\\d+)/portfolio/:imageId(\\d+)',
  requireAuth,
  requireRole('salon_owner', 'admin'),
  asyncHandler(async (req, res) => {
    await loadSalonForEdit(req.params.id, req.user);
    const { rowCount } = await query(
      'DELETE FROM portfolio_images WHERE id = $1 AND salon_id = $2',
      [req.params.imageId, req.params.id],
    );
    if (!rowCount) throw notFound('Image not found');
    res.status(204).end();
  }),
);

module.exports = router;
