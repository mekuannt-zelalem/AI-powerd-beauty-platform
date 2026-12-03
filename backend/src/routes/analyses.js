const express = require('express');
const { z } = require('zod');
const { query } = require('../db');
const validate = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');
const { asyncHandler, notFound } = require('../utils/errors');
const {
  FACE_SHAPES, SKIN_TONES, SKIN_TYPES, UNDERTONES,
} = require('../utils/constants');

const router = express.Router();
router.use(requireAuth);

// Only labels and numeric scores are stored; never camera images (NFR-03).
const schema = z.object({
  faceShape: z.enum(FACE_SHAPES),
  confidence: z.number().min(0).max(1).nullable().optional(),
  skinTone: z.enum(SKIN_TONES),
  skinType: z.enum(SKIN_TYPES).nullable().optional(),
  undertone: z.enum(UNDERTONES).nullable().optional(),
  ita: z.number().min(-90).max(90).nullable().optional(),
  isManual: z.boolean().optional(),
});

router.post('/', validate(schema), asyncHandler(async (req, res) => {
  const {
    faceShape, confidence, skinTone, skinType, undertone, ita, isManual,
  } = req.body;
  const { rows } = await query(
    `INSERT INTO face_analyses (user_id, face_shape, confidence, skin_tone, skin_type, undertone, ita, is_manual)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
    [req.user.id, faceShape, confidence ?? null, skinTone, skinType ?? null, undertone ?? null, ita ?? null, !!isManual],
  );
  res.status(201).json({ analysis: rows[0] });
}));

router.get('/', asyncHandler(async (req, res) => {
  const { rows } = await query(
    'SELECT * FROM face_analyses WHERE user_id = $1 ORDER BY created_at DESC LIMIT 50',
    [req.user.id],
  );
  res.json({ analyses: rows });
}));

router.get('/latest', asyncHandler(async (req, res) => {
  const { rows } = await query(
    'SELECT * FROM face_analyses WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1',
    [req.user.id],
  );
  res.json({ analysis: rows[0] || null });
}));

router.delete('/:id(\\d+)', asyncHandler(async (req, res) => {
  const { rowCount } = await query(
    'DELETE FROM face_analyses WHERE id = $1 AND user_id = $2',
    [req.params.id, req.user.id],
  );
  if (!rowCount) throw notFound('Analysis not found');
  res.status(204).end();
}));

module.exports = router;
