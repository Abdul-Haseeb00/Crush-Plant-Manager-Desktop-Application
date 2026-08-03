// electron/ipc/sale.handler.js
import { ipcMain } from 'electron';
import * as saleService from '../services/sale.service.js';
import * as saleRepository from '../repositories/sale.repository.js';

export const registerSaleHandlers = () => {
  ipcMain.handle('sale:create', (_event, data) => {
    return saleService.createSaleWithItems(data);
  });

  ipcMain.handle('sale:getAll', () => saleService.getAllSales());
  ipcMain.handle('sale:getById', (_event, id) => saleService.getSaleById(id));
  ipcMain.handle('sale:getByCustomer', (_event, customerId) => saleService.getSalesByCustomerId(customerId));
  ipcMain.handle('sale:getByInvoiceNumber', (_event, invoiceNumber) => saleService.getSaleByInvoiceNumber(invoiceNumber));
  ipcMain.handle('sale:update', (_event, id, data) => saleService.updateSale(id, data));
  ipcMain.handle('sale:updateInvoiceStatus', (_event, id, status) => saleService.updateSaleInvoiceStatus(id, status));
  ipcMain.handle('sale:delete', (_event, id) => saleService.deleteSale(id));
  ipcMain.handle('sale:search', (_event, term) => saleService.searchSales(term));
  ipcMain.handle('sale:getItems', (_event, saleId) => saleRepository.selectSaleItemsBySaleId(saleId));
};