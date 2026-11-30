require('dotenv').config({ quiet: true });

const env = process.env.NODE_ENV || 'development';

const config = {
  env,
  port: Number(process.env.PORT || 4000),
  databaseUrl:
    (env === 'test' ? process.env.TEST_DATABASE_URL : null)
    || process.env.DATABASE_URL
    || 'postgres://beauty:beauty@localhost:5432/beauty_ar',
  jwtSecret: process.env.JWT_SECRET || 'dev-only-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  corsOrigin: (process.env.CORS_ORIGIN || 'http://localhost:3000').split(',').map((s) => s.trim()),
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
  cloudinaryUrl: process.env.CLOUDINARY_URL || '',
  uploadDir: process.env.UPLOAD_DIR || 'uploads',
  // Empty = relative /uploads URLs, served through the web app's proxy.
  publicUrl: (process.env.PUBLIC_URL || '').replace(/\/$/, ''),
  databaseSsl: process.env.DATABASE_SSL === 'true',
  // Outgoing e-mail (SMTP). Leave SMTP_HOST empty to log links instead of sending.
  smtpHost: process.env.SMTP_HOST || '',
  smtpPort: Number(process.env.SMTP_PORT || 587),
  smtpUser: process.env.SMTP_USER || '',
  smtpPass: process.env.SMTP_PASS || '',
  smtpSecure: process.env.SMTP_SECURE === 'true',
  mailFrom: process.env.MAIL_FROM || 'Beauty AR <no-reply@beautyar.local>',
};

if (env === 'production' && config.jwtSecret === 'dev-only-secret-change-me') {
  throw new Error('JWT_SECRET must be set in production');
}

module.exports = config;
