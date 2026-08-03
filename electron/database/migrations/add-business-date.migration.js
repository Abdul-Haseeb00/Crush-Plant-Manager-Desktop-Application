import databaseConnection from '../databaseConnection.js';

function columnExists(table, column) {
  const cols = databaseConnection.prepare(`PRAGMA table_info(${table})`).all().map(c => c.name);
  return cols.includes(column);
}

export function addBusinessDateColumns() {
  // 1. sales
  if (!columnExists('sales', 'business_date')) {
    databaseConnection.exec('ALTER TABLE sales ADD COLUMN business_date DATE');
    // Copy sale_date values into business_date
    databaseConnection.exec('UPDATE sales SET business_date = sale_date');
  }

  // 2. payments
  if (!columnExists('payments', 'business_date')) {
    databaseConnection.exec('ALTER TABLE payments ADD COLUMN business_date DATE');
    databaseConnection.exec('UPDATE payments SET business_date = payment_date');
  }

  // 3. expenses
  if (!columnExists('expenses', 'business_date')) {
    databaseConnection.exec('ALTER TABLE expenses ADD COLUMN business_date DATE');
    databaseConnection.exec('UPDATE expenses SET business_date = expense_date');
  }

  console.log('[DB] Business date columns added and populated.');
}