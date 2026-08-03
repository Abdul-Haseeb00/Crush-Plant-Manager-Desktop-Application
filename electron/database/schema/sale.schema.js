import databaseConnection from '../databaseConnection.js';
import { VALID_INVOICE_STATUSES } from '../constants.js';

export function createSalesTable() {
  const statusList = VALID_INVOICE_STATUSES.map(s => `'${s}'`).join(', ');
  databaseConnection.exec(`
    CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_number TEXT UNIQUE,
      customer_id INTEGER NOT NULL,
      sale_date DATE NOT NULL,
      subtotal REAL DEFAULT 0,
      total_trolley_rent REAL DEFAULT 0,
      total_amount REAL NOT NULL,
      trolley_rent REAL DEFAULT 0,
      amount_paid_at_sale REAL DEFAULT 0,
      invoice_status TEXT CHECK(invoice_status IN (${statusList})),
      notes TEXT,
      business_date DATE,                -- new column
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers(id)
    )
  `);
}