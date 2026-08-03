// electron/services/expense.service.js
import * as expenseRepository from '../repositories/expense.repository.js';
import { getCurrentDateString, getMonthStartDateString } from '../utils/dateFormatter.js';

// Create a new expense record
export const createExpense = (expenseData) => {
  const description = expenseData.description;
  const category = expenseData.category;
  const expenseDate = expenseData.expense_date;
  const amount = expenseData.amount;
  const paymentMethod = expenseData.payment_method;

  if (!description || description.trim().length === 0) {
    throw new Error('Expense description is required');
  }
  if (!category) {
    throw new Error('Expense category is required');
  }
  if (!expenseDate) {
    throw new Error('Expense date is required');
  }
  if (!amount || amount <= 0) {
    throw new Error('Expense amount must be greater than zero');
  }
  if (!paymentMethod) {
    throw new Error('Payment method is required');
  }

  // Ensure business_date is set to the user‑selected date
  const dataWithBusinessDate = { ...expenseData, business_date: expenseDate };
  const createdExpense = expenseRepository.insertExpense(dataWithBusinessDate);
  return createdExpense;
};

// Retrieve all expense records
export const getAllExpenses = () => {
  return expenseRepository.selectAllExpenses();
};

// Retrieve expenses filtered by category
export const getExpensesByCategory = (expenseCategory) => {
  return expenseRepository.selectExpensesByCategory(expenseCategory);
};

// Retrieve a single expense by identifier
export const getExpenseById = (expenseId) => {
  const expenseRecord = expenseRepository.selectExpenseById(expenseId);
  if (!expenseRecord) {
    throw new Error(`Expense with identifier ${expenseId} not found`);
  }
  return expenseRecord;
};

// Update an existing expense record
export const updateExpense = (expenseId, expenseData) => {
  const existingExpense = expenseRepository.selectExpenseById(expenseId);
  if (!existingExpense) {
    throw new Error(`Expense with identifier ${expenseId} not found`);
  }

  if (!expenseData.description || expenseData.description.trim().length === 0) {
    throw new Error('Expense description is required');
  }

  // Ensure business_date is updated
  const dataWithBusinessDate = {
    ...expenseData,
    business_date: expenseData.expense_date,
  };

  const updatedExpense = expenseRepository.updateExpense(expenseId, dataWithBusinessDate);
  return updatedExpense;
};

// Delete an expense record
export const deleteExpense = (expenseId) => {
  const existingExpense = expenseRepository.selectExpenseById(expenseId);
  if (!existingExpense) {
    throw new Error(`Expense with identifier ${expenseId} not found`);
  }
  return expenseRepository.deleteExpense(expenseId);
};

// Retrieve expense summary for dashboard metrics
export const getExpenseSummary = () => {
  const currentDate = getCurrentDateString();
  const monthStartDate = getMonthStartDateString();

  const todayTotal = expenseRepository.selectExpenseSummaryForPeriod(currentDate, currentDate);
  const monthTotal = expenseRepository.selectExpenseSummaryForPeriod(monthStartDate, currentDate);
  const categoryBreakdown = expenseRepository.selectExpensesGroupedByCategory(monthStartDate);

  return {
    todayTotal: todayTotal.totalAmount || 0,
    monthToDateTotal: monthTotal.totalAmount || 0,
    categoryBreakdown,
  };
};