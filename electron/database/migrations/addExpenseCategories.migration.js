// electron/database/migrations/addExpenseCategories.migration.js
import databaseConnection from '../databaseConnection.js';

export function addExpenseCategories() {
  // Check if the new categories are already allowed
  const createSql = databaseConnection.prepare(
    `SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'expenses'`
  ).get()?.sql;

  if (createSql && createSql.includes("'kitchen'") && createSql.includes("'extra'")) {
    console.log('[DB] Expense categories already up to date.');
    return;
  }

  databaseConnection.exec(`
    CREATE TABLE expenses_new (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      description TEXT NOT NULL,
      category TEXT NOT NULL CHECK(category IN ('fuel', 'maintenance', 'labor', 'utility', 'rent', 'other', 'kitchen', 'extra')),
      expense_date DATE NOT NULL,
      amount REAL NOT NULL,
      payment_method TEXT NOT NULL CHECK(payment_method IN ('cash', 'bank_transfer', 'cheque', 'vendor_credit')),
      notes TEXT,
      business_date DATE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    INSERT INTO expenses_new
      (id, description, category, expense_date, amount, payment_method, notes, business_date, created_at)
    SELECT id, description, category, expense_date, amount, payment_method, notes, business_date, created_at
    FROM expenses;

    DROP TABLE expenses;
    ALTER TABLE expenses_new RENAME TO expenses;
  `);

  console.log('[DB] Expense categories updated (kitchen, extra now allowed).');
}