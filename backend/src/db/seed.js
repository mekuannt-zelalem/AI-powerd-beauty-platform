const bcrypt = require('bcryptjs');
const { pool } = require('./index');
const { migrate } = require('./migrate');
const {
  products, rules, salons, reviews, CATEGORY_IMAGE,
} = require('./seedData');

const DEMO_PASSWORD = 'Password123!';

async function seed() {
  await migrate();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(`TRUNCATE notifications, appointments, reviews, portfolio_images, services, salons,
      recommendation_rules, collection_looks, collections, look_items, looks, products,
      face_analyses, users RESTART IDENTITY CASCADE`);

    const hash = await bcrypt.hash(DEMO_PASSWORD, 10);
    const users = [
      ['Admin User', 'admin@beautyar.et', 'admin'],
      ['Hana Tesfaye', 'user@beautyar.et', 'user'],
      ['Selam Owner', 'owner@beautyar.et', 'salon_owner'],
      ['Meron Owner', 'owner2@beautyar.et', 'salon_owner'],
    ];
    const userIds = {};
    // eslint-disable-next-line no-restricted-syntax
    for (const [name, email, role] of users) {
      // eslint-disable-next-line no-await-in-loop
      const { rows } = await client.query(
        'INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id',
        [name, email, hash, role],
      );
      userIds[email] = rows[0].id;
    }

    const productIds = {};
    // eslint-disable-next-line no-restricted-syntax
    for (const [name, category, brand, shadeName, shadeHex, style, price, image] of products) {
      // eslint-disable-next-line no-await-in-loop
      const { rows } = await client.query(
        `INSERT INTO products (name, category, brand, shade_name, shade_hex, style, price, image_url)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
        [name, category, brand, shadeName, shadeHex, style, price, image || CATEGORY_IMAGE[category] || null],
      );
      productIds[`${name}|${shadeName}`] = rows[0].id;
    }

    // eslint-disable-next-line no-restricted-syntax
    for (const [faceShape, skinTone, itemType, category, value, reason, key, priority] of rules) {
      if (key && !productIds[key]) throw new Error(`Seed rule references unknown product ${key}`);
      // eslint-disable-next-line no-await-in-loop
      await client.query(
        `INSERT INTO recommendation_rules (face_shape, skin_tone, item_type, category, value, reason, product_id, priority)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [faceShape, skinTone, itemType, category, value, reason, key ? productIds[key] : null, priority],
      );
    }

    const owners = [userIds['owner@beautyar.et'], userIds['owner@beautyar.et'], userIds['owner2@beautyar.et'], userIds['owner2@beautyar.et']];
    const salonIds = [];
    // eslint-disable-next-line no-restricted-syntax
    for (const [i, s] of salons.entries()) {
      // eslint-disable-next-line no-await-in-loop
      const { rows } = await client.query(
        `INSERT INTO salons (owner_id, name, description, address, area, city, phone, opening_hours, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
        [owners[i], s.name, s.description, s.address, s.area, s.city, s.phone, s.openingHours, s.status],
      );
      const salonId = rows[0].id;
      salonIds.push(salonId);
      // eslint-disable-next-line no-restricted-syntax
      for (const [name, type, price, duration] of s.services) {
        // eslint-disable-next-line no-await-in-loop
        await client.query(
          'INSERT INTO services (salon_id, name, type, price, duration_min) VALUES ($1, $2, $3, $4, $5)',
          [salonId, name, type, price, duration],
        );
      }
      // eslint-disable-next-line no-restricted-syntax
      for (const caption of s.portfolio) {
        // eslint-disable-next-line no-await-in-loop
        await client.query(
          'INSERT INTO portfolio_images (salon_id, url, caption) VALUES ($1, $2, $3)',
          [salonId, `placeholder:${encodeURIComponent(caption)}`, caption],
        );
      }
    }

    // eslint-disable-next-line no-restricted-syntax
    for (const [salonIdx, email, rating, comment] of reviews) {
      // eslint-disable-next-line no-await-in-loop
      await client.query(
        'INSERT INTO reviews (salon_id, user_id, rating, comment) VALUES ($1, $2, $3, $4)',
        [salonIds[salonIdx], userIds[email], rating, comment],
      );
    }

    await client.query('COMMIT');
    return {
      users: users.length, products: products.length, rules: rules.length, salons: salons.length, reviews: reviews.length,
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

if (require.main === module) {
  seed()
    .then((counts) => {
      console.log('Seeded', counts, `\nDemo password for all accounts: ${DEMO_PASSWORD}`);
      return pool.end();
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = { seed, DEMO_PASSWORD };
