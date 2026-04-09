-- 建立資料庫（如果不存在）
CREATE DATABASE IF NOT EXISTS fresh_fruit_db
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE fresh_fruit_db;

-- 商品資料（INSERT IGNORE 避免重複插入）
INSERT IGNORE INTO product (id, name, price, category, description, image_url, stock, active) VALUES
(1, '紅富士蘋果', 45, 'classic',  '清脆爽口，甜度適中。',      'https://image.qwenlm.ai/public_source/3055fede-da22-422e-977a-0c16d5e8c576/1f50c0f0f-c976-4dc4-b2e8-ee5884eac8ec.png', 100, true),
(2, '菲律賓香蕉', 30, 'tropical', '軟糯香甜，能量來源。',      'https://image.qwenlm.ai/public_source/3055fede-da22-422e-977a-0c16d5e8c576/16617c5a7-6947-48d1-b2e3-f07e9760a16c.png', 200, true),
(3, '大湖草莓',   120,'berry',    '香氣濃郁，季節限定。',      'https://image.qwenlm.ai/public_source/3055fede-da22-422e-977a-0c16d5e8c576/1c0a40f66-beea-47a0-833b-338a817e8416.png',  50, true),
(4, '金鑽鳳梨',  85, 'tropical', '果肉細緻，不用泡鹽水。',    'https://image.qwenlm.ai/public_source/3055fede-da22-422e-977a-0c16d5e8c576/1dfe7aaf1-37ac-4320-8dfd-286d3b6c6cb4.png',  80, true);

-- 優惠券資料
INSERT IGNORE INTO coupon (id, code, name, type, value, min_spend, active) VALUES
(1, 'SAVE50',  '滿額折 50', 'FIXED',   50.00, 300.00, true),
(2, 'FRESH80', '8折優惠',   'PERCENT', 20.00,   0.00, true);
-- PERCENT 的 value 存折扣百分比，例如 20 = 打八折（折扣 20%）