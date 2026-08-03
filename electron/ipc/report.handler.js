// electron/ipc/report.handler.js
import { ipcMain } from 'electron';
import * as reportService from '../services/report.service.js';

export function registerReportIpc() {
  ipcMain.handle('report:getDashboardSummary', async (_event, options) => {
    try {
      return reportService.getDashboardSummary(options || {});
    } catch (err) {
      console.error('IPC report:getDashboardSummary error:', err);
      throw err;
    }
  });

  ipcMain.handle('report:getSalesReport', async (_event, options) => {
    try {
      return reportService.getSalesReport(options || {});
    } catch (err) {
      console.error('IPC report:getSalesReport error:', err);
      throw err;
    }
  });

  ipcMain.handle('report:getPaymentsReport', async (_event, options) => {
    try {
      return reportService.getPaymentsReport(options || {});
    } catch (err) {
      console.error('IPC report:getPaymentsReport error:', err);
      throw err;
    }
  });

  ipcMain.handle('report:getExpensesReport', async (_event, options) => {
    try {
      return reportService.getExpensesReport(options || {});
    } catch (err) {
      console.error('IPC report:getExpensesReport error:', err);
      throw err;
    }
  });

  ipcMain.handle('report:getOutstandingReport', async () => {
    try {
      return reportService.getOutstandingReport();
    } catch (err) {
      console.error('IPC report:getOutstandingReport error:', err);
      throw err;
    }
  });
}