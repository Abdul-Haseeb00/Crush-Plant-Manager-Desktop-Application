import databaseConnection from '../databaseConnection.js';

export function createPriceHistoryTable() {
  databaseConnection.exec(`
    CREATE TABLE IF NOT EXISTS price_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      old_price_per_trolley REAL,
      new_price_per_trolley REAL NOT NULL,
      old_price_per_ton REAL,
      new_price_per_ton REAL NOT NULL,
      reason TEXT NOT NULL,
      changed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (product_id) REFERENCES products(id)
    )
  `);
}