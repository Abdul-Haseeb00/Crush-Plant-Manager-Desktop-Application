// electron/repositories/expense.repository.js
import databaseConnection from '../database/databaseConnection.js';

// Insert a new expense record into the database
export const insertExpense = (expenseData) => {
  const insertStatement = databaseConnection.prepare(`
    INSERT INTO expenses (description, category, expense_date, business_date, amount, payment_method, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const insertResult = insertStatement.run(
    expenseData.description,
    expenseData.category,
    expenseData.expense_date,
    expenseData.business_date,          // ← user-selected business date
    expenseData.amount,
    expenseData.payment_method,
    expenseData.notes || null
  );

  return { expenseId: insertResult.lastInsertRowid, ...expenseData };
};

// Select all expense records
export const selectAllExpenses = () => {
  const selectStatement = databaseConnection.prepare(`
    SELECT * FROM expenses ORDER BY expense_date DESC, created_at DESC
  `);
  return selectStatement.all();
};

// Select expenses filtered by category
export const selectExpensesByCategory = (expenseCategory) => {
  const selectStatement = databaseConnection.prepare(`
    SELECT * FROM expenses WHERE category = ? ORDER BY expense_date DESC
  `);
  return selectStatement.all(expenseCategory);
};

// Select a single expense by its unique identifier
export const selectExpenseById = (expenseId) => {
  const selectStatement = databaseConnection.prepare(`
    SELECT * FROM expenses WHERE id = ?
  `);
  return selectStatement.get(expenseId);
};

// Update an existing expense record
export const updateExpense = (expenseId, expenseData) => {
  const updateStatement = databaseConnection.prepare(`
    UPDATE expenses 
    SET description = ?, category = ?, expense_date = ?, business_date = ?, amount = ?, payment_method = ?, notes = ?
    WHERE id = ?
  `);

  updateStatement.run(
    expenseData.description,
    expenseData.category,
    expenseData.expense_date,
    expenseData.business_date,          // ← update business date
    expenseData.amount,
    expenseData.payment_method,
    expenseData.notes || null,
    expenseId
  );

  return { expenseId, ...expenseData };
};

// Delete an expense record from the database
export const deleteExpense = (expenseId) => {
  const deleteStatement = databaseConnection.prepare(`
    DELETE FROM expenses WHERE id = ?
  `);
  deleteStatement.run(expenseId);
  return { success: true, expenseId };
};

// Select expense summary for a date range
export const selectExpenseSummaryForPeriod = (startDate, endDate) => {
  const selectStatement = databaseConnection.prepare(`
    SELECT COALESCE(SUM(amount), 0) as totalAmount
    FROM expenses WHERE expense_date >= ? AND expense_date <= ?
  `);
  return selectStatement.get(startDate, endDate);
};

// Select expenses grouped by category for a date range
export const selectExpensesGroupedByCategory = (startDate) => {
  const selectStatement = databaseConnection.prepare(`
    SELECT category, COALESCE(SUM(amount), 0) as categoryTotal
    FROM expenses 
    WHERE expense_date >= ?
    GROUP BY category
    ORDER BY categoryTotal DESC
  `);
  return selectStatement.all(startDate);
};