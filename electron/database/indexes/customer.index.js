import databaseConnection from '../databaseConnection.js';

export function createCustomerIndexes() {
  databaseConnection.exec(`
    CREATE INDEX IF NOT EXISTS idx_customers_name ON customers(name);
    CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers(phone);
  `);
}