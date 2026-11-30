const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const multer = require('multer');
const config = require('../config');
const { requireAuth } = require('../middleware/auth');
const { asyncHandler, badRequest } = require('../utils/errors');

const router = express.Router();

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(null, ALLOWED.includes(file.mimetype)),
});

let cloudinary = null;
if (config.cloudinaryUrl) {
  // eslint-disable-next-line global-require
  cloudinary = require('cloudinary').v2;
  cloudinary.config({ secure: true });
}

function uploadToCloudinary(buffer, folder) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream({ folder, resource_type: 'image' }, (err, result) => {
      if (err) reject(err); else resolve(result.secure_url);
    });
    stream.end(buffer);
  });
}

/**
 * Stores product images, salon covers/portfolio photos and user-approved look snapshots.
 * Uses Cloudinary when CLOUDINARY_URL is set (production), otherwise the local uploads folder.
 * Snapshots are only sent here after an explicit user action (NFR-03).
 */
router.post('/', requireAuth, upload.single('image'), asyncHandler(async (req, res) => {
  if (!req.file) throw badRequest('Attach a JPEG, PNG or WebP image (max 5 MB) in the "image" field');
  const folder = ['products', 'salons', 'snapshots'].includes(req.body.folder) ? req.body.folder : 'misc';
  let url;
  if (cloudinary) {
    url = await uploadToCloudinary(req.file.buffer, `beauty-ar/${folder}`);
  } else {
    const ext = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' }[req.file.mimetype];
    const dir = path.resolve(config.uploadDir, folder);
    fs.mkdirSync(dir, { recursive: true });
    const name = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
    fs.writeFileSync(path.join(dir, name), req.file.buffer);
    url = `${config.publicUrl}/uploads/${folder}/${name}`;
  }
  res.status(201).json({ url });
}));

module.exports = router;
