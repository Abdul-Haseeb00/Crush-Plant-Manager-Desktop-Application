import databaseConnection from '../databaseConnection.js';
import { VALID_EXPENSE_CATEGORIES } from '../constants.js';

export function createExpensesTable() {
  const cats = VALID_EXPENSE_CATEGORIES.map(c => `'${c}'`).join(', ');
  databaseConnection.exec(`
    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      description TEXT NOT NULL,
      category TEXT NOT NULL CHECK(category IN (${cats})),
      expense_date DATE NOT NULL,
      amount REAL NOT NULL,
      payment_method TEXT NOT NULL CHECK(payment_method IN ('cash', 'bank_transfer', 'cheque', 'vendor_credit')),
      notes TEXT,
      business_date DATE,                -- new column
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
}