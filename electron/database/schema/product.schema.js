import databaseConnection from '../databaseConnection.js';
import { VALID_PRODUCT_CATEGORIES } from '../constants.js';

export function createProductsTable() {
  const cats = VALID_PRODUCT_CATEGORIES.map(c => `'${c}'`).join(', ');
  databaseConnection.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL CHECK(category IN (${cats})),
      price_per_trolley REAL NOT NULL,
      price_per_ton REAL NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
}