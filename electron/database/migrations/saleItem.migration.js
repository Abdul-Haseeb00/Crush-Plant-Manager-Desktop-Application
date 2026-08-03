// electron/database/migrations/saleItem.migration.js
import databaseConnection from '../databaseConnection.js';

function getColumnNamesForTable(tableName) {
  return databaseConnection.prepare(`PRAGMA table_info(${tableName})`).all().map(c => c.name);
}

export function migrateSaleItemsNewColumns() {
  const cols = getColumnNamesForTable('sale_items');

  // Ensure product_type exists (new column for trolley/dumper)
  if (!cols.includes('product_type')) {
    databaseConnection.exec(`ALTER TABLE sale_items ADD COLUMN product_type TEXT NOT NULL DEFAULT 'trolley'`);
    console.log('[DB] Added product_type to sale_items.');
  }

  // Original migration (skip if already done)
  if (cols.includes('price_per_product')) return;

  if (!cols.includes('price_per_product')) databaseConnection.exec('ALTER TABLE sale_items ADD COLUMN price_per_product REAL NOT NULL DEFAULT 0');
  if (!cols.includes('trolley_rent_per_product')) databaseConnection.exec('ALTER TABLE sale_items ADD COLUMN trolley_rent_per_product REAL DEFAULT 0');
  if (!cols.includes('product_total')) databaseConnection.exec('ALTER TABLE sale_items ADD COLUMN product_total REAL NOT NULL DEFAULT 0');
  if (!cols.includes('trolley_rent_total')) databaseConnection.exec('ALTER TABLE sale_items ADD COLUMN trolley_rent_total REAL NOT NULL DEFAULT 0');

  databaseConnection.exec(`
    UPDATE sale_items
    SET price_per_product = COALESCE(price_per_trolley, 0),
        trolley_rent_per_product = COALESCE(trolley_rent, 0),
        product_total = COALESCE(price_per_trolley, 0) * quantity,
        trolley_rent_total = COALESCE(trolley_rent, 0) * quantity,
        line_total = (COALESCE(price_per_trolley, 0) * quantity) + (COALESCE(trolley_rent, 0) * quantity)
  `);

  // Attempt to drop old columns (ignore if fails)
  try { if (cols.includes('price_per_trolley')) databaseConnection.exec('ALTER TABLE sale_items DROP COLUMN price_per_trolley'); } catch {}
  try { if (cols.includes('trolley_quantity')) databaseConnection.exec('ALTER TABLE sale_items DROP COLUMN trolley_quantity'); } catch {}
  try { if (cols.includes('trolley_rent')) databaseConnection.exec('ALTER TABLE sale_items DROP COLUMN trolley_rent'); } catch {}
  console.log('[DB] Sale items migrated to new column names.');
}