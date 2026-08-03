import { ipcMain } from 'electron';
import * as expenseService from '../services/expense.service.js';

export const registerExpenseHandlers = () => {
  ipcMain.handle('expense:create', (event, expenseData) => {
    return expenseService.createExpense(expenseData);
  });

  ipcMain.handle('expense:getAll', () => {
    return expenseService.getAllExpenses();
  });

  ipcMain.handle('expense:getByCategory', (event, category) => {
    return expenseService.getExpensesByCategory(category);
  });

  ipcMain.handle('expense:getById', (event, expenseId) => {
    return expenseService.getExpenseById(expenseId);
  });

  ipcMain.handle('expense:update', (event, expenseId, expenseData) => {
    return expenseService.updateExpense(expenseId, expenseData);
  });

  ipcMain.handle('expense:delete', (event, expenseId) => {
    return expenseService.deleteExpense(expenseId);
  });

  ipcMain.handle('expense:getSummary', (event, startDate, endDate) => {
    return expenseService.getExpenseSummary(startDate, endDate);
  });
};