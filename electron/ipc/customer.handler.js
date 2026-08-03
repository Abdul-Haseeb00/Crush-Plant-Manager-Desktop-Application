import { ipcMain } from 'electron';
import * as customerService from '../services/customer.service.js';

export const registerCustomerHandlers = () => {
  ipcMain.handle('customer:create', (event, customerData) => {
    return customerService.createCustomer(customerData);
  });

  ipcMain.handle('customer:getAll', () => {
    return customerService.getAllCustomers();
  });

  ipcMain.handle('customer:getById', (event, customerId) => {
    return customerService.getCustomerById(customerId);
  });

  ipcMain.handle('customer:update', (event, customerId, customerData) => {
    return customerService.updateCustomer(customerId, customerData);
  });

  ipcMain.handle('customer:delete', (event, customerId) => {
    return customerService.deleteCustomer(customerId);
  });

  ipcMain.handle('customer:search', (event, searchTerm) => {
    return customerService.searchCustomers(searchTerm);
  });

  ipcMain.handle('customer:ledger', (event, customerId) => {
    return customerService.buildCustomerLedger(customerId);
  });
};