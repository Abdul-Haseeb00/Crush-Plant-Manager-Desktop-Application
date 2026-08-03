import databaseConnection from '../databaseConnection.js';
import { VALID_PAYMENT_METHODS } from '../constants.js';

export function createPaymentsTable() {
  const methods = VALID_PAYMENT_METHODS.map(m => `'${m}'`).join(', ');
  databaseConnection.exec(`
    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      sale_id INTEGER REFERENCES sales(id),
      amount REAL NOT NULL,
      payment_method TEXT NOT NULL CHECK(payment_method IN (${methods})),
      payment_date DATE NOT NULL,
      reference_number TEXT,
      notes TEXT,
      business_date DATE,                -- new column
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers(id)
    )
  `);
}