// electron/database/migrations/product.migration.js
import databaseConnection from '../databaseConnection.js';

export function migrateProductRenamePricePerTon() {
  const columns = databaseConnection.prepare(`PRAGMA table_info(products)`).all().map(c => c.name);
  
  // Rename price_per_ton → price_per_dumper if the old column still exists
  if (columns.includes('price_per_ton') && !columns.includes('price_per_dumper')) {
    databaseConnection.exec(`ALTER TABLE products RENAME COLUMN price_per_ton TO price_per_dumper`);
    console.log('[DB] Renamed products.price_per_ton → price_per_dumper.');
  } 
  // If neither column exists, add the new one
  else if (!columns.includes('price_per_dumper')) {
    databaseConnection.exec(`ALTER TABLE products ADD COLUMN price_per_dumper REAL NOT NULL DEFAULT 0`);
    console.log('[DB] Added products.price_per_dumper with default 0.');
  }
}

export function migratePriceHistoryRenameColumns() {
  const columns = databaseConnection.prepare(`PRAGMA table_info(price_history)`).all().map(c => c.name);

  // Rename old_price_per_ton → old_price_per_dumper
  if (columns.includes('old_price_per_ton') && !columns.includes('old_price_per_dumper')) {
    databaseConnection.exec(`ALTER TABLE price_history RENAME COLUMN old_price_per_ton TO old_price_per_dumper`);
    console.log('[DB] Renamed old_price_per_ton → old_price_per_dumper');
  } 
  // If the old column is gone but new column doesn't exist yet, add it
  else if (!columns.includes('old_price_per_dumper')) {
    databaseConnection.exec(`ALTER TABLE price_history ADD COLUMN old_price_per_dumper REAL`);
    console.log('[DB] Added old_price_per_dumper');
  }

  // Rename new_price_per_ton → new_price_per_dumper
  if (columns.includes('new_price_per_ton') && !columns.includes('new_price_per_dumper')) {
    databaseConnection.exec(`ALTER TABLE price_history RENAME COLUMN new_price_per_ton TO new_price_per_dumper`);
    console.log('[DB] Renamed new_price_per_ton → new_price_per_dumper');
  } 
  // If the old column is gone but new column doesn't exist yet, add it
  else if (!columns.includes('new_price_per_dumper')) {
    databaseConnection.exec(`ALTER TABLE price_history ADD COLUMN new_price_per_dumper REAL NOT NULL DEFAULT 0`);
    console.log('[DB] Added new_price_per_dumper');
  }
}