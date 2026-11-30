const { query } = require('../db');

/**
 * Rule-based recommendation engine (Report Section 3.2 / UC-05).
 * A rule matches when its face_shape and skin_tone are equal to the input or NULL (wildcard).
 * More specific rules (both fields set) are ranked first, then by priority.
 */
async function recommend({ faceShape, skinTone, limitPerType = 8 }) {
  const { rows } = await query(
    `SELECT r.id, r.face_shape, r.skin_tone, r.item_type, r.category, r.value, r.reason, r.priority,
            p.id AS product_id, p.name AS product_name, p.category AS product_category,
            p.shade_hex, p.shade_name, p.style, p.image_url, p.brand,
            ((r.face_shape IS NOT NULL)::int + (r.skin_tone IS NOT NULL)::int) AS specificity
       FROM recommendation_rules r
       LEFT JOIN products p ON p.id = r.product_id AND p.is_active
      WHERE r.is_active
        AND (r.face_shape IS NULL OR r.face_shape = $1)
        AND (r.skin_tone IS NULL OR r.skin_tone = $2)
        AND NOT (r.face_shape IS NULL AND r.skin_tone IS NULL)
      ORDER BY specificity DESC, r.priority DESC, r.id`,
    [faceShape || null, skinTone || null],
  );

  const grouped = { makeup: [], accessory: [], hairstyle: [] };
  const seen = new Set();
  rows.forEach((r) => {
    const key = `${r.item_type}:${r.product_id || r.value}`;
    if (seen.has(key) || grouped[r.item_type].length >= limitPerType) return;
    seen.add(key);
    grouped[r.item_type].push({
      ruleId: r.id,
      category: r.category,
      value: r.value,
      reason: r.reason,
      matchedOn: { faceShape: r.face_shape, skinTone: r.skin_tone },
      product: r.product_id ? {
        id: r.product_id,
        name: r.product_name,
        category: r.product_category,
        brand: r.brand,
        shadeHex: r.shade_hex,
        shadeName: r.shade_name,
        style: r.style,
        imageUrl: r.image_url,
      } : null,
    });
  });

  return {
    faceShape: faceShape || null,
    skinTone: skinTone || null,
    makeup: grouped.makeup,
    accessories: grouped.accessory,
    hairstyles: grouped.hairstyle,
  };
}

module.exports = { recommend };
