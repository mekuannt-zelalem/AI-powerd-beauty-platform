const crypto = require('crypto');
const express = require('express');
const bcrypt = require('bcryptjs');
const { z } = require('zod');
const config = require('../config');
const { query } = require('../db');
const validate = require('../middleware/validate');
const { signToken, requireAuth } = require('../middleware/auth');
const { sendMail } = require('../services/mailer');
const {
  asyncHandler, unauthorized, badRequest, conflict,
} = require('../utils/errors');

const router = express.Router();

const publicUser = (u) => ({
  id: u.id, name: u.name, email: u.email, role: u.role, createdAt: u.created_at,
});

const registerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  role: z.enum(['user', 'salon_owner']).default('user'),
});

router.post('/register', validate(registerSchema), asyncHandler(async (req, res) => {
  const {
    name, email, password, role,
  } = req.body;
  const exists = await query('SELECT 1 FROM users WHERE email = $1', [email]);
  if (exists.rowCount) throw conflict('Email is already registered');
  const hash = await bcrypt.hash(password, 10);
  const { rows } = await query(
    `INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at`,
    [name, email, hash, role],
  );
  res.status(201).json({ token: signToken(rows[0]), user: publicUser(rows[0]) });
}));

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

router.post('/login', validate(loginSchema), asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const { rows } = await query('SELECT * FROM users WHERE email = $1', [email]);
  const user = rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    throw unauthorized('Invalid email or password');
  }
  if (!user.is_active) throw unauthorized('This account has been suspended');
  res.json({ token: signToken(user), user: publicUser(user) });
}));

// JWTs are stateless; the client discards its token. Endpoint kept for API symmetry (FR-01).
router.post('/logout', (req, res) => res.json({ message: 'Logged out' }));

router.get('/me', requireAuth, (req, res) => res.json({ user: req.user }));

// Update own profile (name only for now).
router.patch(
  '/me',
  requireAuth,
  validate(z.object({ name: z.string().trim().min(2).max(120) })),
  asyncHandler(async (req, res) => {
    const { rows } = await query(
      'UPDATE users SET name = $1 WHERE id = $2 RETURNING id, name, email, role, created_at',
      [req.body.name, req.user.id],
    );
    res.json({ user: publicUser(rows[0]) });
  }),
);

router.post(
  '/change-password',
  requireAuth,
  validate(z.object({
    currentPassword: z.string().min(1),
    newPassword: z.string().min(8, 'Password must be at least 8 characters').max(128),
  })),
  asyncHandler(async (req, res) => {
    const { rows } = await query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
    if (!rows[0] || !(await bcrypt.compare(req.body.currentPassword, rows[0].password_hash))) {
      throw badRequest('Current password is incorrect');
    }
    const hash = await bcrypt.hash(req.body.newPassword, 10);
    await query('UPDATE users SET password_hash = $1 WHERE id = $2', [hash, req.user.id]);
    res.json({ message: 'Password updated.' });
  }),
);

// Soft-delete: deactivates the account so history (looks, reviews) is preserved.
router.delete('/me', requireAuth, asyncHandler(async (req, res) => {
  await query('UPDATE users SET is_active = FALSE WHERE id = $1', [req.user.id]);
  res.json({ message: 'Account deleted.' });
}));

router.post(
  '/forgot-password',
  validate(z.object({ email: z.string().trim().toLowerCase().email() })),
  asyncHandler(async (req, res) => {
    const { rows } = await query('SELECT id FROM users WHERE email = $1 AND is_active', [req.body.email]);
    const response = { message: 'If the email is registered, a reset link has been generated.' };
    if (rows[0]) {
      const token = crypto.randomBytes(32).toString('hex');
      const hash = crypto.createHash('sha256').update(token).digest('hex');
      await query(
        `UPDATE users SET reset_token_hash = $1, reset_expires_at = NOW() + INTERVAL '1 hour'
         WHERE id = $2`,
        [hash, rows[0].id],
      );
      const link = `${config.frontendUrl}/reset-password?token=${token}`;
      const sent = await sendMail({
        to: req.body.email,
        subject: 'Reset your Beauty AR password',
        text: `Reset your password using this link (valid for 1 hour):\n\n${link}\n\nIf you did not request this, ignore this e-mail.`,
        html: `<p>Reset your <strong>Beauty AR</strong> password using the link below (valid for 1 hour):</p><p><a href="${link}">${link}</a></p><p>If you did not request this, ignore this e-mail.</p>`,
      }).catch(() => false);
      // When no SMTP provider is configured, fall back to returning the link outside production.
      if (!sent && config.env !== 'production') response.resetLink = link;
      if (!sent && config.env === 'production') console.log(`Password reset requested for user ${rows[0].id} (no SMTP configured)`);
    }
    res.json(response);
  }),
);

router.post(
  '/reset-password',
  validate(z.object({ token: z.string().min(10), password: z.string().min(8).max(128) })),
  asyncHandler(async (req, res) => {
    const hash = crypto.createHash('sha256').update(req.body.token).digest('hex');
    const { rows } = await query(
      'SELECT id FROM users WHERE reset_token_hash = $1 AND reset_expires_at > NOW()',
      [hash],
    );
    if (!rows[0]) throw badRequest('Reset link is invalid or has expired');
    const pwHash = await bcrypt.hash(req.body.password, 10);
    await query(
      'UPDATE users SET password_hash = $1, reset_token_hash = NULL, reset_expires_at = NULL WHERE id = $2',
      [pwHash, rows[0].id],
    );
    res.json({ message: 'Password updated. You can now log in.' });
  }),
);

module.exports = router;
