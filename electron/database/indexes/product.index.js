import databaseConnection from '../databaseConnection.js';

export function createProductIndexes() {
  databaseConnection.exec(`
    CREATE INDEX IF NOT EXISTS idx_products_name ON products(name);
    CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
  `);
}