-- Admin-only order archive: archived orders leave the main admin list and are
-- shown under the "Arhivate" tab. NULL = active. Does not touch status/payment.

SET @col_exists := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'orders'
    AND COLUMN_NAME = 'archived_at'
);
SET @ddl := IF(@col_exists = 0,
  'ALTER TABLE orders ADD COLUMN archived_at TIMESTAMP NULL DEFAULT NULL',
  'SELECT 1');
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @idx_exists := (
  SELECT COUNT(*) FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'orders'
    AND INDEX_NAME = 'idx_orders_archived_at'
);
SET @ddl := IF(@idx_exists = 0,
  'ALTER TABLE orders ADD INDEX idx_orders_archived_at (archived_at)',
  'SELECT 1');
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
