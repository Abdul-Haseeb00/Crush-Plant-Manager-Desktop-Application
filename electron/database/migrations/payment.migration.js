import databaseConnection from '../databaseConnection.js';

function getColumnNamesForTable(tableName) {
  return databaseConnection.prepare(`PRAGMA table_info(${tableName})`).all().map(c => c.name);
}

export function migratePaymentsTableForSaleId() {
  if (!getColumnNamesForTable('payments').includes('sale_id')) {
    databaseConnection.exec('ALTER TABLE payments ADD COLUMN sale_id INTEGER REFERENCES sales(id)');
  }
}

export function migrateExistingPaymentsToAllocations() {
  const count = databaseConnection.prepare('SELECT COUNT(*) as count FROM payment_allocations').get().count;
  if (count > 0) return;
  databaseConnection.exec(`
    INSERT INTO payment_allocations (payment_id, sale_id, allocated_amount)
    SELECT id, sale_id, amount FROM payments WHERE sale_id IS NOT NULL
  `);
}