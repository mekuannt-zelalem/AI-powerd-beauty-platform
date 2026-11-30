-- AI-Powered Beauty AR Platform: database schema (see Report Fig. 4.7 / Table 4.8)

CREATE TABLE IF NOT EXISTS users (
  id               SERIAL PRIMARY KEY,
  name             VARCHAR(120) NOT NULL,
  email            VARCHAR(255) NOT NULL UNIQUE,
  password_hash    VARCHAR(255) NOT NULL,
  role             VARCHAR(20)  NOT NULL DEFAULT 'user'
                   CHECK (role IN ('user', 'salon_owner', 'admin')),
  is_active        BOOLEAN      NOT NULL DEFAULT TRUE,
  reset_token_hash VARCHAR(255),
  reset_expires_at TIMESTAMPTZ,
  created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS face_analyses (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  face_shape  VARCHAR(20) NOT NULL CHECK (face_shape IN ('oval','round','square','heart','oblong')),
  confidence  NUMERIC(5,4),
  skin_tone   VARCHAR(20) NOT NULL CHECK (skin_tone IN ('very_light','light','intermediate','tan','brown','dark')),
  ita         NUMERIC(6,2),
  skin_type   VARCHAR(20) CHECK (skin_type IN ('dry','oily','normal','combination')),
  undertone   VARCHAR(10) CHECK (undertone IN ('warm','cool','neutral')),
  is_manual   BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Keep the new columns in sync on databases created before they existed.
ALTER TABLE face_analyses ADD COLUMN IF NOT EXISTS skin_type VARCHAR(20)
  CHECK (skin_type IN ('dry','oily','normal','combination'));
ALTER TABLE face_analyses ADD COLUMN IF NOT EXISTS undertone VARCHAR(10)
  CHECK (undertone IN ('warm','cool','neutral'));

CREATE TABLE IF NOT EXISTS products (
  id          SERIAL PRIMARY KEY,
  name        VARCHAR(150) NOT NULL,
  category    VARCHAR(20)  NOT NULL
              CHECK (category IN ('lipstick','blush','eyeshadow','eyebrow','glasses','earrings','foundation','mascara','highlighter','lipgloss')),
  brand       VARCHAR(100),
  shade_name  VARCHAR(100),
  shade_hex   CHAR(7) NOT NULL CHECK (shade_hex ~ '^#[0-9A-Fa-f]{6}$'),
  style       VARCHAR(40),
  image_url   TEXT,
  asset_url   TEXT,
  price       NUMERIC(10,2),
  description TEXT,
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);

-- Keep the category CHECK in sync on databases created before new categories existed.
ALTER TABLE products DROP CONSTRAINT IF EXISTS products_category_check;
ALTER TABLE products ADD CONSTRAINT products_category_check
  CHECK (category IN ('lipstick','blush','eyeshadow','eyebrow','glasses','earrings','foundation','mascara','highlighter','lipgloss'));

CREATE TABLE IF NOT EXISTS looks (
  id           SERIAL PRIMARY KEY,
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name         VARCHAR(120) NOT NULL,
  face_shape   VARCHAR(20),
  skin_tone    VARCHAR(20),
  snapshot_url TEXT,
  share_token  VARCHAR(64) UNIQUE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS look_items (
  id         SERIAL PRIMARY KEY,
  look_id    INTEGER NOT NULL REFERENCES looks(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id),
  shade_hex  CHAR(7) NOT NULL,
  intensity  NUMERIC(3,2) NOT NULL DEFAULT 0.7 CHECK (intensity BETWEEN 0 AND 1),
  UNIQUE (look_id, product_id)
);

CREATE TABLE IF NOT EXISTS collections (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name       VARCHAR(120) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, name)
);

CREATE TABLE IF NOT EXISTS collection_looks (
  collection_id INTEGER NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
  look_id       INTEGER NOT NULL REFERENCES looks(id) ON DELETE CASCADE,
  added_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (collection_id, look_id)
);

CREATE TABLE IF NOT EXISTS recommendation_rules (
  id          SERIAL PRIMARY KEY,
  face_shape  VARCHAR(20) CHECK (face_shape IN ('oval','round','square','heart','oblong')),
  skin_tone   VARCHAR(20) CHECK (skin_tone IN ('very_light','light','intermediate','tan','brown','dark')),
  item_type   VARCHAR(20) NOT NULL CHECK (item_type IN ('makeup','accessory','hairstyle')),
  category    VARCHAR(20),
  value       VARCHAR(150) NOT NULL,
  reason      TEXT,
  product_id  INTEGER REFERENCES products(id) ON DELETE SET NULL,
  priority    INTEGER NOT NULL DEFAULT 0,
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS salons (
  id          SERIAL PRIMARY KEY,
  owner_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name        VARCHAR(150) NOT NULL,
  description TEXT,
  address     VARCHAR(255),
  area        VARCHAR(100),
  city        VARCHAR(100) NOT NULL DEFAULT 'Dilla',
  phone       VARCHAR(30),
  email       VARCHAR(255),
  cover_url   TEXT,
  opening_hours VARCHAR(150),
  status      VARCHAR(20) NOT NULL DEFAULT 'pending'
              CHECK (status IN ('pending','approved','suspended')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS services (
  id           SERIAL PRIMARY KEY,
  salon_id     INTEGER NOT NULL REFERENCES salons(id) ON DELETE CASCADE,
  name         VARCHAR(150) NOT NULL,
  type         VARCHAR(30) NOT NULL
               CHECK (type IN ('hair','makeup','nails','skin','brows','bridal','other')),
  price        NUMERIC(10,2) NOT NULL CHECK (price >= 0),
  duration_min INTEGER NOT NULL DEFAULT 60 CHECK (duration_min > 0),
  description  TEXT,
  is_active    BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS portfolio_images (
  id         SERIAL PRIMARY KEY,
  salon_id   INTEGER NOT NULL REFERENCES salons(id) ON DELETE CASCADE,
  url        TEXT NOT NULL,
  caption    VARCHAR(200),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS staff (
  id           SERIAL PRIMARY KEY,
  salon_id     INTEGER NOT NULL REFERENCES salons(id) ON DELETE CASCADE,
  name         VARCHAR(150) NOT NULL,
  title        VARCHAR(100),
  bio          TEXT,
  photo_url    TEXT,
  specialties  TEXT[] NOT NULL DEFAULT '{}',
  is_active    BOOLEAN NOT NULL DEFAULT TRUE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_staff_salon ON staff(salon_id);

CREATE TABLE IF NOT EXISTS appointments (
  id             SERIAL PRIMARY KEY,
  user_id        INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  salon_id       INTEGER NOT NULL REFERENCES salons(id) ON DELETE CASCADE,
  service_id     INTEGER NOT NULL REFERENCES services(id),
  date           DATE NOT NULL,
  time           VARCHAR(5) NOT NULL,
  note           TEXT,
  status         VARCHAR(20) NOT NULL DEFAULT 'pending'
                 CHECK (status IN ('pending','confirmed','declined','rescheduled','cancelled')),
  proposed_date  DATE,
  proposed_time  VARCHAR(5),
  owner_note     TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_appointments_salon ON appointments(salon_id, status);

CREATE TABLE IF NOT EXISTS reviews (
  id         SERIAL PRIMARY KEY,
  salon_id   INTEGER NOT NULL REFERENCES salons(id) ON DELETE CASCADE,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating     SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment    TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (salon_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_reviews_salon ON reviews(salon_id);

CREATE TABLE IF NOT EXISTS notifications (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  message    TEXT NOT NULL,
  link       VARCHAR(255),
  is_read    BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
