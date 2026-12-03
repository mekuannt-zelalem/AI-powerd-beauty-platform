// Sample catalog and rules for the demo. Shades are self-created (not licensed brand data) and
// deliberately cover very light to dark skin tones (NFR-09).

const products = [
  // Lipsticks
  ['Velvet Matte', 'lipstick', 'Dilla Beauty', 'Nude Rose', '#C98B86', null, 450],
  ['Velvet Matte', 'lipstick', 'Dilla Beauty', 'Coral Bloom', '#E2675A', null, 450],
  ['Velvet Matte', 'lipstick', 'Dilla Beauty', 'Classic Red', '#B5162B', null, 450],
  ['Velvet Matte', 'lipstick', 'Dilla Beauty', 'Berry Wine', '#7B1E3A', null, 450],
  ['Velvet Matte', 'lipstick', 'Dilla Beauty', 'Deep Plum', '#5A1F3D', null, 450],
  ['Satin Glow', 'lipstick', 'Sidama Glow', 'Pink Petal', '#D9739A', null, 520],
  ['Satin Glow', 'lipstick', 'Sidama Glow', 'Terracotta', '#A4473A', null, 520],
  ['Satin Glow', 'lipstick', 'Sidama Glow', 'Mocha Brown', '#7A4436', null, 520],
  ['Satin Glow', 'lipstick', 'Sidama Glow', 'Brick Spice', '#8E2F25', null, 520],
  ['Satin Glow', 'lipstick', 'Sidama Glow', 'Chocolate', '#4E2A22', null, 520],
  ['Satin Glow', 'lipstick', 'Sidama Glow', 'Fuchsia Pop', '#C2185B', null, 520],
  ['Satin Glow', 'lipstick', 'Sidama Glow', 'Caramel Nude', '#B07558', null, 520],
  // Blush
  ['Silk Blush', 'blush', 'Dilla Beauty', 'Soft Pink', '#F2A7B5', null, 380],
  ['Silk Blush', 'blush', 'Dilla Beauty', 'Peach', '#F4A88A', null, 380],
  ['Silk Blush', 'blush', 'Dilla Beauty', 'Rose Gold', '#D88A80', null, 380],
  ['Silk Blush', 'blush', 'Dilla Beauty', 'Berry Flush', '#B04A63', null, 380],
  ['Silk Blush', 'blush', 'Dilla Beauty', 'Warm Amber', '#C46A3C', null, 380],
  ['Silk Blush', 'blush', 'Dilla Beauty', 'Deep Raisin', '#7E3445', null, 380],
  // Eyeshadow
  ['Lid Color', 'eyeshadow', 'Sidama Glow', 'Champagne', '#E8C9A0', null, 300],
  ['Lid Color', 'eyeshadow', 'Sidama Glow', 'Bronze', '#A06A3A', null, 300],
  ['Lid Color', 'eyeshadow', 'Sidama Glow', 'Smoky Taupe', '#6E5B57', null, 300],
  ['Lid Color', 'eyeshadow', 'Sidama Glow', 'Royal Plum', '#5C2C5E', null, 300],
  ['Lid Color', 'eyeshadow', 'Sidama Glow', 'Gold Leaf', '#C9A23A', null, 300],
  ['Lid Color', 'eyeshadow', 'Sidama Glow', 'Emerald', '#1F6B52', null, 300],
  // Eyebrows (style used by the AR renderer)
  ['Brow Definer', 'eyebrow', 'Dilla Beauty', 'Soft Brown – Natural', '#6B4A35', 'natural', 250],
  ['Brow Definer', 'eyebrow', 'Dilla Beauty', 'Dark Brown – Arched', '#3E2A20', 'arched', 250],
  ['Brow Definer', 'eyebrow', 'Dilla Beauty', 'Espresso – Straight', '#2B1D17', 'straight', 250],
  ['Brow Definer', 'eyebrow', 'Dilla Beauty', 'Soft Black – Bold', '#1A1414', 'bold', 250],
  // Glasses (style chooses the 3D frame geometry)
  ['Classic Round Frames', 'glasses', 'Lensa Optics', 'Gold', '#C8A951', 'round', 1800],
  ['Rectangle Frames', 'glasses', 'Lensa Optics', 'Matte Black', '#1C1C1C', 'rectangle', 1600],
  ['Cat-Eye Frames', 'glasses', 'Lensa Optics', 'Tortoise Red', '#7A2E2E', 'cat-eye', 1900],
  ['Aviator Frames', 'glasses', 'Lensa Optics', 'Silver', '#B8BCC2', 'aviator', 2100],
  ['Oversized Square Frames', 'glasses', 'Lensa Optics', 'Clear Brown', '#6B4B3A', 'square', 1700],
  ['Browline Frames', 'glasses', 'Lensa Optics', 'Black & Gold', '#2A2A2A', 'browline', 2000],
  // Earrings (style chooses the 3D geometry)
  ['Pearl Studs', 'earrings', 'Habesha Jewels', 'Pearl', '#F3EEE6', 'stud', 900],
  ['Small Gold Hoops', 'earrings', 'Habesha Jewels', 'Gold', '#D4AF37', 'hoop', 1200],
  ['Large Silver Hoops', 'earrings', 'Habesha Jewels', 'Silver', '#C0C0C0', 'hoop-large', 1300],
  ['Teardrop Earrings', 'earrings', 'Habesha Jewels', 'Emerald', '#2E8B57', 'drop', 1500],
  ['Habesha Cross Drops', 'earrings', 'Habesha Jewels', 'Gold', '#D4AF37', 'cross', 1700],
  ['Chandelier Earrings', 'earrings', 'Habesha Jewels', 'Rose Gold', '#B76E79', 'chandelier', 2200],
  // Foundation (evening base; shades span very light to deep skin tones)
  ['Velvet Base', 'foundation', 'Dilla Beauty', 'Porcelain 100', '#F2DFD0', null, 650],
  ['Velvet Base', 'foundation', 'Dilla Beauty', 'Ivory 200', '#E7C4AC', null, 650],
  ['Velvet Base', 'foundation', 'Dilla Beauty', 'Sand 300', '#D6A985', null, 650],
  ['Velvet Base', 'foundation', 'Dilla Beauty', 'Honey 400', '#BF875F', null, 650],
  ['Velvet Base', 'foundation', 'Dilla Beauty', 'Amber 500', '#9A5F3C', null, 650],
  ['Velvet Base', 'foundation', 'Dilla Beauty', 'Espresso 600', '#6B4028', null, 650],
  ['Velvet Base', 'foundation', 'Dilla Beauty', 'Ebony 700', '#46301F', null, 650],
  // Mascara
  ['Lash Amplifier', 'mascara', 'Sidama Glow', 'Black', '#171310', null, 420],
  ['Lash Amplifier', 'mascara', 'Sidama Glow', 'Brown Black', '#2B1D15', null, 420],
  ['Lash Amplifier', 'mascara', 'Sidama Glow', 'Deep Navy', '#1F2536', null, 420],
  // Highlighter
  ['Lumen Glow', 'highlighter', 'Dilla Beauty', 'Pearl', '#F4E7CE', null, 480],
  ['Lumen Glow', 'highlighter', 'Dilla Beauty', 'Rose Gold', '#E7B7A4', null, 480],
  ['Lumen Glow', 'highlighter', 'Dilla Beauty', 'Bronze', '#C08A55', null, 480],
  // Lip gloss
  ['Glass Shine', 'lipgloss', 'Sidama Glow', 'Clear Pink', '#EE9BAD', null, 460],
  ['Glass Shine', 'lipgloss', 'Sidama Glow', 'Coral Shine', '#F07B66', null, 460],
  ['Glass Shine', 'lipgloss', 'Sidama Glow', 'Berry Glaze', '#8E2A4E', null, 460],
];

// [face_shape, skin_tone, item_type, category, value, reason, productKey(name|shade) or null, priority]
const rules = [
  // --- Face shape → glasses / earrings / brows / hairstyles ---
  ['oval', null, 'accessory', 'glasses', 'Most frame shapes; try oversized square or aviator', 'Balanced proportions suit almost any frame.', 'Oversized Square Frames|Clear Brown', 5],
  ['oval', null, 'accessory', 'glasses', 'Aviator frames', 'Keeps natural balance of an oval face.', 'Aviator Frames|Silver', 4],
  ['oval', null, 'accessory', 'earrings', 'Teardrop earrings', 'Mirror the soft oval outline.', 'Teardrop Earrings|Emerald', 5],
  ['oval', null, 'accessory', 'earrings', 'Small hoops', 'Simple shapes keep the face balanced.', 'Small Gold Hoops|Gold', 3],
  ['oval', null, 'makeup', 'eyebrow', 'Soft natural brow', 'A gentle arch follows the natural balance.', 'Brow Definer|Soft Brown – Natural', 3],
  ['oval', null, 'hairstyle', 'hairstyle', 'Long layers or a sleek middle part', 'Shows off balanced proportions.', null, 5],
  ['oval', null, 'hairstyle', 'hairstyle', 'High puff or curly afro', 'Volume on top works with balanced features.', null, 4],
  ['oval', null, 'hairstyle', 'hairstyle', 'Box braids (any length)', 'Versatile style that suits oval faces.', null, 3],

  ['round', null, 'accessory', 'glasses', 'Rectangle frames', 'Angular frames add definition and make the face look longer.', 'Rectangle Frames|Matte Black', 5],
  ['round', null, 'accessory', 'glasses', 'Browline frames', 'A strong top line adds structure.', 'Browline Frames|Black & Gold', 4],
  ['round', null, 'accessory', 'earrings', 'Long drop or chandelier earrings', 'Vertical lines lengthen the face.', 'Chandelier Earrings|Rose Gold', 5],
  ['round', null, 'accessory', 'earrings', 'Teardrop earrings', 'Elongate the face.', 'Teardrop Earrings|Emerald', 3],
  ['round', null, 'makeup', 'eyebrow', 'High arched brow', 'An arch adds height and angles.', 'Brow Definer|Dark Brown – Arched', 4],
  ['round', null, 'hairstyle', 'hairstyle', 'Side-swept long layers', 'Asymmetry and length slim a round face.', null, 5],
  ['round', null, 'hairstyle', 'hairstyle', 'High top knot or high puff', 'Height on top elongates the face.', null, 4],
  ['round', null, 'hairstyle', 'hairstyle', 'Long knotless braids', 'Long vertical lines lengthen the face.', null, 3],

  ['square', null, 'accessory', 'glasses', 'Round frames', 'Curves soften a strong jawline.', 'Classic Round Frames|Gold', 5],
  ['square', null, 'accessory', 'glasses', 'Cat-eye frames', 'Upswept corners draw attention upward.', 'Cat-Eye Frames|Tortoise Red', 4],
  ['square', null, 'accessory', 'earrings', 'Hoop earrings', 'Circular shapes soften angles.', 'Large Silver Hoops|Silver', 5],
  ['square', null, 'accessory', 'earrings', 'Pearl studs', 'Round, delicate shapes balance angles.', 'Pearl Studs|Pearl', 2],
  ['square', null, 'makeup', 'eyebrow', 'Soft rounded brow', 'Curved brows soften angular features.', 'Brow Definer|Soft Brown – Natural', 4],
  ['square', null, 'hairstyle', 'hairstyle', 'Soft curls or waves around the jaw', 'Texture softens a strong jaw.', null, 5],
  ['square', null, 'hairstyle', 'hairstyle', 'Side part with long layers', 'Breaks up symmetry of a square face.', null, 4],
  ['square', null, 'hairstyle', 'hairstyle', 'Twist-out with volume at the sides', 'Rounded volume balances the jaw.', null, 3],

  ['heart', null, 'accessory', 'glasses', 'Round frames or light rimless frames', 'Light, rounded frames balance a wider forehead.', 'Classic Round Frames|Gold', 5],
  ['heart', null, 'accessory', 'glasses', 'Aviator frames', 'Wider bottom balances a narrow chin.', 'Aviator Frames|Silver', 4],
  ['heart', null, 'accessory', 'earrings', 'Chandelier or wide-bottom earrings', 'Width near the jaw balances a narrow chin.', 'Chandelier Earrings|Rose Gold', 5],
  ['heart', null, 'accessory', 'earrings', 'Teardrop earrings', 'Add width at chin level.', 'Teardrop Earrings|Emerald', 4],
  ['heart', null, 'makeup', 'eyebrow', 'Softly rounded brow', 'Softens a wide forehead.', 'Brow Definer|Soft Brown – Natural', 3],
  ['heart', null, 'hairstyle', 'hairstyle', 'Chin-length bob or side-swept bangs', 'Adds fullness near the chin and narrows the forehead.', null, 5],
  ['heart', null, 'hairstyle', 'hairstyle', 'Shoulder-length curls', 'Volume at the bottom balances the face.', null, 4],
  ['heart', null, 'hairstyle', 'hairstyle', 'Low bun with face-framing pieces', 'Softens a wider forehead.', null, 3],

  ['oblong', null, 'accessory', 'glasses', 'Oversized square frames', 'Deep, wide frames shorten a long face.', 'Oversized Square Frames|Clear Brown', 5],
  ['oblong', null, 'accessory', 'glasses', 'Browline frames', 'A strong horizontal line breaks up length.', 'Browline Frames|Black & Gold', 4],
  ['oblong', null, 'accessory', 'earrings', 'Studs or small hoops', 'Short earrings avoid lengthening the face.', 'Pearl Studs|Pearl', 5],
  ['oblong', null, 'accessory', 'earrings', 'Small gold hoops', 'Round shapes add width.', 'Small Gold Hoops|Gold', 4],
  ['oblong', null, 'makeup', 'eyebrow', 'Straight flat brow', 'A horizontal brow shortens a long face.', 'Brow Definer|Espresso – Straight', 4],
  ['oblong', null, 'hairstyle', 'hairstyle', 'Blunt bangs or curtain fringe', 'Bangs shorten the visible face length.', null, 5],
  ['oblong', null, 'hairstyle', 'hairstyle', 'Voluminous curls at the sides', 'Width at the sides balances length.', null, 4],
  ['oblong', null, 'hairstyle', 'hairstyle', 'Shoulder-length layered cut', 'Avoids extra length.', null, 3],

  // --- Skin tone → makeup shades ---
  [null, 'very_light', 'makeup', 'lipstick', 'Soft pinks and nude rose', 'Light, cool-leaning shades look natural on very light skin.', 'Satin Glow|Pink Petal', 5],
  [null, 'very_light', 'makeup', 'lipstick', 'Nude rose', 'Close to natural lip color.', 'Velvet Matte|Nude Rose', 4],
  [null, 'very_light', 'makeup', 'blush', 'Soft pink blush', 'Gives a natural flush.', 'Silk Blush|Soft Pink', 5],
  [null, 'very_light', 'makeup', 'eyeshadow', 'Champagne or taupe', 'Soft neutrals avoid harsh contrast.', 'Lid Color|Champagne', 4],

  [null, 'light', 'makeup', 'lipstick', 'Coral or classic red', 'Brightens light skin.', 'Velvet Matte|Coral Bloom', 5],
  [null, 'light', 'makeup', 'lipstick', 'Classic red', 'Strong contrast for evenings.', 'Velvet Matte|Classic Red', 4],
  [null, 'light', 'makeup', 'blush', 'Peach blush', 'Warm and fresh.', 'Silk Blush|Peach', 5],
  [null, 'light', 'makeup', 'eyeshadow', 'Smoky taupe', 'Defines without overpowering.', 'Lid Color|Smoky Taupe', 4],

  [null, 'intermediate', 'makeup', 'lipstick', 'Caramel nude or terracotta', 'Warm mid-tones flatter medium skin.', 'Satin Glow|Caramel Nude', 5],
  [null, 'intermediate', 'makeup', 'lipstick', 'Fuchsia pop', 'A bright pop that stands out on medium skin.', 'Satin Glow|Fuchsia Pop', 3],
  [null, 'intermediate', 'makeup', 'blush', 'Rose gold blush', 'Warm glow for medium skin.', 'Silk Blush|Rose Gold', 5],
  [null, 'intermediate', 'makeup', 'eyeshadow', 'Gold leaf', 'Metallic warmth enhances medium tones.', 'Lid Color|Gold Leaf', 4],

  [null, 'tan', 'makeup', 'lipstick', 'Terracotta or brick', 'Earthy warm reds suit tan skin.', 'Satin Glow|Terracotta', 5],
  [null, 'tan', 'makeup', 'lipstick', 'Berry wine', 'Deep berry adds richness.', 'Velvet Matte|Berry Wine', 4],
  [null, 'tan', 'makeup', 'blush', 'Warm amber blush', 'Warm orange-brown flatters tan skin.', 'Silk Blush|Warm Amber', 5],
  [null, 'tan', 'makeup', 'eyeshadow', 'Bronze', 'Bronze brings out warmth.', 'Lid Color|Bronze', 5],

  [null, 'brown', 'makeup', 'lipstick', 'Brick spice or mocha', 'Rich warm shades complement brown skin.', 'Satin Glow|Brick Spice', 5],
  [null, 'brown', 'makeup', 'lipstick', 'Berry wine', 'Deep berry gives definition.', 'Velvet Matte|Berry Wine', 4],
  [null, 'brown', 'makeup', 'lipstick', 'Mocha brown', 'An everyday nude for brown skin.', 'Satin Glow|Mocha Brown', 3],
  [null, 'brown', 'makeup', 'blush', 'Berry flush blush', 'Visible color without looking ashy.', 'Silk Blush|Berry Flush', 5],
  [null, 'brown', 'makeup', 'eyeshadow', 'Gold leaf or emerald', 'Jewel tones and gold glow on brown skin.', 'Lid Color|Gold Leaf', 4],

  [null, 'dark', 'makeup', 'lipstick', 'Deep plum or chocolate', 'Deep, rich shades look striking on dark skin.', 'Velvet Matte|Deep Plum', 5],
  [null, 'dark', 'makeup', 'lipstick', 'Chocolate', 'A natural deep nude for dark skin.', 'Satin Glow|Chocolate', 4],
  [null, 'dark', 'makeup', 'lipstick', 'Fuchsia pop', 'Bold brights stand out beautifully.', 'Satin Glow|Fuchsia Pop', 3],
  [null, 'dark', 'makeup', 'blush', 'Deep raisin blush', 'Pigmented enough to show on dark skin.', 'Silk Blush|Deep Raisin', 5],
  [null, 'dark', 'makeup', 'eyeshadow', 'Royal plum or gold', 'Saturated jewel tones flatter dark skin.', 'Lid Color|Royal Plum', 5],

  // --- Skin tone → foundation, mascara, highlighter, lip gloss ---
  [null, 'very_light', 'makeup', 'foundation', 'Porcelain base', 'A base shade that disappears into very light skin.', 'Velvet Base|Porcelain 100', 6],
  [null, 'very_light', 'makeup', 'mascara', 'Black mascara', 'Defines light lashes without looking heavy.', 'Lash Amplifier|Black', 3],
  [null, 'very_light', 'makeup', 'lipgloss', 'Clear pink gloss', 'A sheer wash of shine that flatters fair skin.', 'Glass Shine|Clear Pink', 4],

  [null, 'light', 'makeup', 'foundation', 'Ivory base', 'Even tone without a mask-like finish on light skin.', 'Velvet Base|Ivory 200', 6],
  [null, 'light', 'makeup', 'mascara', 'Brown black mascara', 'Softer than pure black, still defined.', 'Lash Amplifier|Brown Black', 3],
  [null, 'light', 'makeup', 'highlighter', 'Pearl highlighter', 'A cool pearl glow suits light skin.', 'Lumen Glow|Pearl', 4],
  [null, 'light', 'makeup', 'lipgloss', 'Coral shine', 'A fresh glossy pop for light skin.', 'Glass Shine|Coral Shine', 3],

  [null, 'intermediate', 'makeup', 'foundation', 'Sand base', 'Warm neutral that blends into medium skin.', 'Velvet Base|Sand 300', 6],
  [null, 'intermediate', 'makeup', 'mascara', 'Black mascara', 'Classic definition for medium skin.', 'Lash Amplifier|Black', 3],
  [null, 'intermediate', 'makeup', 'highlighter', 'Rose gold highlighter', 'Warm metallic glow flatters medium skin.', 'Lumen Glow|Rose Gold', 5],
  [null, 'intermediate', 'makeup', 'lipgloss', 'Berry glaze', 'A glossy berry stain-like finish.', 'Glass Shine|Berry Glaze', 3],

  [null, 'tan', 'makeup', 'foundation', 'Honey base', 'Golden undertone base for tan skin.', 'Velvet Base|Honey 400', 6],
  [null, 'tan', 'makeup', 'mascara', 'Brown black mascara', 'Warm brown-black flatters tan skin.', 'Lash Amplifier|Brown Black', 3],
  [null, 'tan', 'makeup', 'highlighter', 'Bronze highlighter', 'Bronze brings out warmth on tan skin.', 'Lumen Glow|Bronze', 5],
  [null, 'tan', 'makeup', 'lipgloss', 'Coral shine', 'Warm coral gloss complements tan skin.', 'Glass Shine|Coral Shine', 4],

  [null, 'brown', 'makeup', 'foundation', 'Amber base', 'Rich amber base matches brown skin.', 'Velvet Base|Amber 500', 6],
  [null, 'brown', 'makeup', 'mascara', 'Black mascara', 'High-contrast definition on brown skin.', 'Lash Amplifier|Black', 3],
  [null, 'brown', 'makeup', 'highlighter', 'Bronze highlighter', 'Pigmented enough to show on brown skin.', 'Lumen Glow|Bronze', 5],
  [null, 'brown', 'makeup', 'lipgloss', 'Berry glaze', 'Deep glossy berry flatters brown skin.', 'Glass Shine|Berry Glaze', 4],

  [null, 'dark', 'makeup', 'foundation', 'Espresso base', 'Deep base that blends into dark skin.', 'Velvet Base|Espresso 600', 6],
  [null, 'dark', 'makeup', 'mascara', 'Black mascara', 'Bold definition for dark skin.', 'Lash Amplifier|Black', 4],
  [null, 'dark', 'makeup', 'mascara', 'Deep navy mascara', 'A subtle colour alternative to black.', 'Lash Amplifier|Deep Navy', 2],
  [null, 'dark', 'makeup', 'highlighter', 'Rose gold highlighter', 'Metallic warmth glows on dark skin.', 'Lumen Glow|Rose Gold', 5],
  [null, 'dark', 'makeup', 'lipgloss', 'Berry glaze', 'Rich glossy finish for dark skin.', 'Glass Shine|Berry Glaze', 4],

  // A few combined rules (more specific, ranked first)
  ['heart', 'brown', 'makeup', 'lipstick', 'Terracotta satin', 'Warm mid-depth shade balances a heart face and brown skin.', 'Satin Glow|Terracotta', 6],
  ['round', 'dark', 'accessory', 'earrings', 'Gold Habesha cross drops', 'Long gold drops lengthen the face and glow on dark skin.', 'Habesha Cross Drops|Gold', 6],
];

const salons = [
  {
    name: 'Habesha Glow Beauty Salon',
    area: 'Sessa Mate',
    city: 'Dilla',
    address: 'Near Dilla University main gate',
    phone: '+251 911 000 001',
    description: 'Bridal makeup, braiding and natural hair care with experienced stylists.',
    openingHours: 'Mon–Sat 08:00–19:00',
    status: 'approved',
    services: [
      ['Bridal Makeup', 'bridal', 3500, 120], ['Box Braids', 'hair', 1200, 240], ['Silk Press', 'hair', 800, 90],
      ['Evening Makeup', 'makeup', 1200, 60], ['Brow Shaping', 'brows', 250, 20],
    ],
    portfolio: ['Bridal look with gold accents', 'Knotless braids', 'Evening glam'],
  },
  {
    name: 'Sidama Style Studio',
    area: 'Harr Wenshe',
    city: 'Dilla',
    address: 'Main road, next to the bus station',
    phone: '+251 911 000 002',
    description: 'Modern cuts, colour and makeup for every occasion.',
    openingHours: 'Daily 09:00–20:00',
    status: 'approved',
    services: [
      ['Haircut & Style', 'hair', 400, 45], ['Hair Colouring', 'hair', 1500, 120], ['Gel Manicure', 'nails', 500, 60],
      ['Natural Day Makeup', 'makeup', 600, 45],
    ],
    portfolio: ['Curly cut', 'Natural makeup'],
  },
  {
    name: 'Queen Sheba Nails & Spa',
    area: 'Bedecha',
    city: 'Dilla',
    address: 'Bedecha, opposite the market',
    phone: '+251 911 000 003',
    description: 'Nail art, facials, and relaxing spa treatments.',
    openingHours: 'Mon–Sat 09:00–18:00',
    status: 'approved',
    services: [
      ['Classic Facial', 'skin', 700, 60], ['Nail Art', 'nails', 650, 75], ['Pedicure', 'nails', 450, 50],
    ],
    portfolio: ['Floral nail art'],
  },
  {
    name: 'Addis Brow Bar',
    area: 'Bole',
    city: 'Addis Ababa',
    address: 'Bole Road, Edna Mall area',
    phone: '+251 911 000 004',
    description: 'Brow lamination, threading and tinting specialists.',
    openingHours: 'Daily 10:00–21:00',
    status: 'pending',
    services: [['Brow Lamination', 'brows', 900, 45], ['Threading', 'brows', 200, 15]],
    portfolio: [],
  },
];

// Fallback product images per category (served from the frontend's /images folder).
const CATEGORY_IMAGE = {
  lipstick: '/images/lipstick.jpg',
  lipgloss: '/images/lipstick.jpg',
  blush: '/images/portrait4.jpg',
  eyeshadow: '/images/portrait2.jpg',
  mascara: '/images/brushes.jpg',
  foundation: '/images/portrait3.jpg',
  highlighter: '/images/portrait1.jpg',
  eyebrow: '/images/brushes.jpg',
  earrings: '/images/earrings.jpg',
  glasses: '/images/salon2.jpg',
};

// [salon index, user email, rating, comment]
const reviews = [
  [0, 'user@beautyar.et', 5, 'The bridal makeup was flawless and the team was so professional.'],
  [0, 'owner2@beautyar.et', 4, 'Lovely studio and easy booking through the app.'],
  [1, 'user@beautyar.et', 4, 'Great modern cuts, very neat work.'],
  [2, 'user@beautyar.et', 5, 'Best nail art in Dilla, hands down.'],
];

module.exports = {
  products, rules, salons, reviews, CATEGORY_IMAGE,
};
