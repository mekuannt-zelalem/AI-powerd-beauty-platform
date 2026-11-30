const express = require('express');
const { z } = require('zod');
const { query, withTransaction } = require('../db');
const validate = require('../middleware/validate');
const { requireAuth, requireRole } = require('../middleware/auth');
const {
  asyncHandler, notFound, badRequest, forbidden, conflict,
} = require('../utils/errors');
const { notify } = require('../services/notifications');

const router = express.Router();
router.use(requireAuth);

const DATE = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD');
const TIME = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:MM (24h)');

// True when the date/time is strictly in the future (server local time).
function isFuture(date, time) {
  const dt = new Date(`${date}T${time}:00`);
  return !Number.isNaN(dt.getTime()) && dt.getTime() > Date.now();
}

const APPT_SELECT = `
  SELECT a.*, s.name AS salon_name, s.owner_id, sv.name AS service_name, sv.price AS service_price,
         sv.duration_min, u.name AS user_name, u.email AS user_email
    FROM appointments a
    JOIN salons s ON s.id = a.salon_id
    JOIN services sv ON sv.id = a.service_id
    JOIN users u ON u.id = a.user_id`;

const createSchema = z.object({
  salonId: z.number().int().positive(),
  serviceId: z.number().int().positive(),
  date: DATE,
  time: TIME,
  note: z.string().trim().max(500).optional().nullable(),
});

// UC-08 Request Appointment
router.post('/', requireRole('user'), validate(createSchema), asyncHandler(async (req, res) => {
  const {
    salonId, serviceId, date, time, note,
  } = req.body;
  if (!isFuture(date, time)) throw badRequest('Date and time must be in the future');
  const salonRes = await query('SELECT id, name, owner_id, status FROM salons WHERE id = $1', [salonId]);
  const salon = salonRes.rows[0];
  if (!salon) throw notFound('Salon not found');
  if (salon.status !== 'approved') throw badRequest('This salon is not accepting appointments');
  const svc = await query(
    'SELECT id, name FROM services WHERE id = $1 AND salon_id = $2 AND is_active',
    [serviceId, salonId],
  );
  if (!svc.rowCount) throw badRequest('Service is not offered by this salon');
  const dup = await query(
    `SELECT 1 FROM appointments WHERE user_id = $1 AND salon_id = $2 AND date = $3 AND time = $4
     AND status IN ('pending','confirmed','rescheduled')`,
    [req.user.id, salonId, date, time],
  );
  if (dup.rowCount) throw conflict('You already have a request at this salon for that time');

  const { rows } = await query(
    `INSERT INTO appointments (user_id, salon_id, service_id, date, time, note)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
    [req.user.id, salonId, serviceId, date, time, note || null],
  );
  await notify(
    salon.owner_id,
    `New appointment request from ${req.user.name}: ${svc.rows[0].name} on ${date} at ${time}`,
    '/owner/appointments',
  );
  const full = await query(`${APPT_SELECT} WHERE a.id = $1`, [rows[0].id]);
  res.status(201).json({ appointment: full.rows[0] });
}));

router.get('/mine', asyncHandler(async (req, res) => {
  const { rows } = await query(
    `${APPT_SELECT} WHERE a.user_id = $1 ORDER BY a.date DESC, a.time DESC`,
    [req.user.id],
  );
  res.json({ appointments: rows });
}));

// UC-10 Manage Appointment Requests: list for the owner's salons
router.get('/salon', requireRole('salon_owner', 'admin'), asyncHandler(async (req, res) => {
  const params = [req.user.id];
  let where = 's.owner_id = $1';
  if (req.query.status) {
    params.push(String(req.query.status));
    where += ` AND a.status = $${params.length}`;
  }
  const { rows } = await query(
    `${APPT_SELECT} WHERE ${where}
     ORDER BY (a.status = 'pending') DESC, a.date ASC, a.time ASC`,
    params,
  );
  res.json({ appointments: rows });
}));

const respondSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('accept'), ownerNote: z.string().max(500).optional() }),
  z.object({ action: z.literal('decline'), ownerNote: z.string().max(500).optional() }),
  z.object({
    action: z.literal('reschedule'), proposedDate: DATE, proposedTime: TIME, ownerNote: z.string().max(500).optional(),
  }),
]);

router.patch(
  '/:id(\\d+)/respond',
  requireRole('salon_owner', 'admin'),
  validate(respondSchema),
  asyncHandler(async (req, res) => {
    const result = await withTransaction(async (client) => {
      const { rows } = await client.query(`${APPT_SELECT} WHERE a.id = $1 FOR UPDATE OF a`, [req.params.id]);
      const appt = rows[0];
      if (!appt) throw notFound('Appointment not found');
      if (appt.owner_id !== req.user.id && req.user.role !== 'admin') throw forbidden();
      if (!['pending', 'rescheduled'].includes(appt.status)) {
        throw badRequest(`This request is already ${appt.status}`);
      }
      const { action, ownerNote } = req.body;
      let status;
      let msg;
      let proposedDate = null;
      let proposedTime = null;
      if (action === 'accept') {
        status = 'confirmed';
        msg = `${appt.salon_name} confirmed your ${appt.service_name} appointment on ${appt.date} at ${appt.time}`;
      } else if (action === 'decline') {
        status = 'declined';
        msg = `${appt.salon_name} declined your ${appt.service_name} request for ${appt.date} at ${appt.time}`;
      } else {
        if (!isFuture(req.body.proposedDate, req.body.proposedTime)) {
          throw badRequest('Proposed date and time must be in the future');
        }
        status = 'rescheduled';
        proposedDate = req.body.proposedDate;
        proposedTime = req.body.proposedTime;
        msg = `${appt.salon_name} proposed a new time for ${appt.service_name}: ${proposedDate} at ${proposedTime}`;
      }
      await client.query(
        `UPDATE appointments SET status = $1, proposed_date = $2, proposed_time = $3,
                owner_note = COALESCE($4, owner_note), updated_at = NOW() WHERE id = $5`,
        [status, proposedDate, proposedTime, ownerNote || null, appt.id],
      );
      await notify(appt.user_id, msg, '/appointments', client);
      return appt.id;
    });
    const full = await query(`${APPT_SELECT} WHERE a.id = $1`, [result]);
    res.json({ appointment: full.rows[0] });
  }),
);

// User accepts the salon's proposed new time.
router.patch('/:id(\\d+)/accept-proposal', asyncHandler(async (req, res) => {
  const { rows } = await query(`${APPT_SELECT} WHERE a.id = $1`, [req.params.id]);
  const appt = rows[0];
  if (!appt || appt.user_id !== req.user.id) throw notFound('Appointment not found');
  if (appt.status !== 'rescheduled') throw badRequest('There is no proposed time to accept');
  await query(
    `UPDATE appointments SET status = 'confirmed', date = proposed_date, time = proposed_time,
            proposed_date = NULL, proposed_time = NULL, updated_at = NOW() WHERE id = $1`,
    [appt.id],
  );
  await notify(
    appt.owner_id,
    `${appt.user_name} accepted the new time (${appt.proposed_date} ${appt.proposed_time}) for ${appt.service_name}`,
    '/owner/appointments',
  );
  const full = await query(`${APPT_SELECT} WHERE a.id = $1`, [appt.id]);
  res.json({ appointment: full.rows[0] });
}));

router.patch('/:id(\\d+)/cancel', asyncHandler(async (req, res) => {
  const { rows } = await query(`${APPT_SELECT} WHERE a.id = $1`, [req.params.id]);
  const appt = rows[0];
  if (!appt || appt.user_id !== req.user.id) throw notFound('Appointment not found');
  if (['declined', 'cancelled'].includes(appt.status)) throw badRequest(`This request is already ${appt.status}`);
  await query("UPDATE appointments SET status = 'cancelled', updated_at = NOW() WHERE id = $1", [appt.id]);
  await notify(
    appt.owner_id,
    `${appt.user_name} cancelled the ${appt.service_name} appointment on ${appt.date} at ${appt.time}`,
    '/owner/appointments',
  );
  const full = await query(`${APPT_SELECT} WHERE a.id = $1`, [appt.id]);
  res.json({ appointment: full.rows[0] });
}));

module.exports = router;
