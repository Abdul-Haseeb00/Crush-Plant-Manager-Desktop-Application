import { ipcMain } from 'electron';
import * as paymentService from '../services/payment.service.js';

export const registerPaymentHandlers = () => {
  ipcMain.handle('payment:create', (event, paymentData) => paymentService.createPayment(paymentData));
  ipcMain.handle('payment:getAll', () => paymentService.getAllPayments());
  ipcMain.handle('payment:getById', (event, id) => paymentService.getPaymentById(id));
  ipcMain.handle('payment:getByCustomer', (event, customerId) => paymentService.getPaymentsByCustomer(customerId));
  ipcMain.handle('payment:getBySale', (event, saleId) => paymentService.getPaymentsBySale(saleId));
  ipcMain.handle('payment:delete', (event, id) => paymentService.deletePayment(id));
  
  ipcMain.handle('payment:getCustomerBalance', (event, customerId) => {
    return paymentService.getCustomerBalance(customerId);
  });
};