-- Data awal katalog jersey untuk Neon PostgreSQL (idempoten).
-- Jalankan setelah db/schema.sql di Neon SQL Editor.

INSERT INTO categories (id, name, slug, description, is_active)
VALUES
  ('cat_futsal_sepakbola', 'Futsal & Sepak Bola', 'futsal-sepak-bola', 'Jersey tim futsal dan sepak bola bahan dry-fit ringan.', TRUE),
  ('cat_sepakbola', 'Sepak Bola', 'sepak-bola', 'Jersey sepak bola klasik dan modern untuk kompetisi.', TRUE),
  ('cat_basket', 'Basket', 'basket', 'Singlet dan setelan jersey basket breathable.', TRUE),
  ('cat_lari_komunitas', 'Lari & Komunitas', 'lari-komunitas', 'Jersey lari ultralite untuk fun run dan komunitas.', TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO products (id, sku, name, category, description, material, base_price, is_active, accent_color, badge)
VALUES
  (
    'prod_futsal_pro',
    'JRS-FUT-PRO',
    'Futsal Pro Dry-Fit',
    'Futsal & Sepak Bola',
    'Cutting athletic modern dengan bahan berpori ringan untuk sirkulasi udara maksimal di lapangan.',
    'Milano Dry-Fit 160gsm',
    135000,
    TRUE,
    '#059669',
    'Terlaris'
  ),
  (
    'prod_soccer_retro',
    'JRS-SOC-RTR',
    'Football Retro Collar',
    'Sepak Bola',
    'Desain klasik kerah V-neck berlis dengan detail sublimasi tajam anti luntur.',
    'Brazil Emboss Premium',
    155000,
    TRUE,
    '#0f172a',
    'Favorit Tim'
  ),
  (
    'prod_basket_set',
    'JRS-BSK-ELV',
    'Basket Singlet Elevate',
    'Basket',
    'Potongan sleeveless ergonomis dengan jahitan rantai kuat untuk intensitas pertandingan tinggi.',
    'Hexa Mesh Breathable',
    145000,
    TRUE,
    '#b45309',
    NULL
  ),
  (
    'prod_running_lite',
    'JRS-RUN-AIR',
    'Running Club Ultralite',
    'Lari & Komunitas',
    'Super ringan dan cepat kering, ideal untuk event lari, fun run, dan komunitas olahraga.',
    'Benzema Ultralite 135gsm',
    115000,
    TRUE,
    '#0284c7',
    'Baru'
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO product_variants (id, product_id, size, sku, price_adjustment, is_available)
VALUES
  -- Futsal Pro Dry-Fit
  ('var_fp_s', 'prod_futsal_pro', 'S', 'JRS-FUT-PRO-S', 0, TRUE),
  ('var_fp_m', 'prod_futsal_pro', 'M', 'JRS-FUT-PRO-M', 0, TRUE),
  ('var_fp_l', 'prod_futsal_pro', 'L', 'JRS-FUT-PRO-L', 0, TRUE),
  ('var_fp_xl', 'prod_futsal_pro', 'XL', 'JRS-FUT-PRO-XL', 0, TRUE),
  ('var_fp_xxl', 'prod_futsal_pro', 'XXL', 'JRS-FUT-PRO-XXL', 15000, TRUE),
  ('var_fp_3xl', 'prod_futsal_pro', '3XL', 'JRS-FUT-PRO-3XL', 25000, TRUE),
  -- Football Retro Collar
  ('var_sr_s', 'prod_soccer_retro', 'S', 'JRS-SOC-RTR-S', 0, TRUE),
  ('var_sr_m', 'prod_soccer_retro', 'M', 'JRS-SOC-RTR-M', 0, TRUE),
  ('var_sr_l', 'prod_soccer_retro', 'L', 'JRS-SOC-RTR-L', 0, TRUE),
  ('var_sr_xl', 'prod_soccer_retro', 'XL', 'JRS-SOC-RTR-XL', 0, TRUE),
  ('var_sr_xxl', 'prod_soccer_retro', 'XXL', 'JRS-SOC-RTR-XXL', 15000, TRUE),
  ('var_sr_3xl', 'prod_soccer_retro', '3XL', 'JRS-SOC-RTR-3XL', 25000, TRUE),
  -- Basket Singlet Elevate
  ('var_bs_s', 'prod_basket_set', 'S', 'JRS-BSK-ELV-S', 0, TRUE),
  ('var_bs_m', 'prod_basket_set', 'M', 'JRS-BSK-ELV-M', 0, TRUE),
  ('var_bs_l', 'prod_basket_set', 'L', 'JRS-BSK-ELV-L', 0, TRUE),
  ('var_bs_xl', 'prod_basket_set', 'XL', 'JRS-BSK-ELV-XL', 0, TRUE),
  ('var_bs_xxl', 'prod_basket_set', 'XXL', 'JRS-BSK-ELV-XXL', 15000, TRUE),
  -- Running Club Ultralite
  ('var_rl_xs', 'prod_running_lite', 'XS', 'JRS-RUN-AIR-XS', 0, TRUE),
  ('var_rl_s', 'prod_running_lite', 'S', 'JRS-RUN-AIR-S', 0, TRUE),
  ('var_rl_m', 'prod_running_lite', 'M', 'JRS-RUN-AIR-M', 0, TRUE),
  ('var_rl_l', 'prod_running_lite', 'L', 'JRS-RUN-AIR-L', 0, TRUE),
  ('var_rl_xl', 'prod_running_lite', 'XL', 'JRS-RUN-AIR-XL', 0, TRUE),
  ('var_rl_xxl', 'prod_running_lite', 'XXL', 'JRS-RUN-AIR-XXL', 12000, TRUE)
ON CONFLICT (id) DO NOTHING;
