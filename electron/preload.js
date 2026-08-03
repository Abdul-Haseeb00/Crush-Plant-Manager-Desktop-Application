// electron/preload.js
import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('api', {
  // ── Window controls ──
  window: {
    minimize: () => ipcRenderer.send('window:minimize'),
    maximize: () => ipcRenderer.send('window:maximize'),
    close: () => ipcRenderer.send('window:close'),
  },

  // ── App version ──
  application: {
    getVersion: () => ipcRenderer.invoke('application:getVersion'),
  },

  // ── Universal Search ──
  search: {
    everything: (query) =>
      ipcRenderer.invoke('search:everything', query),
    recent: () =>
      ipcRenderer.invoke('search:recent'),
  },

  // ── Customer ──
  customer: {
    getAll: () => ipcRenderer.invoke('customer:getAll'),
    getById: (id) => ipcRenderer.invoke('customer:getById', id),
    create: (data) => ipcRenderer.invoke('customer:create', data),
    update: (id, data) => ipcRenderer.invoke('customer:update', id, data),
    delete: (id) => ipcRenderer.invoke('customer:delete', id),
    search: (term) => ipcRenderer.invoke('customer:search', term),
    ledger: (id) => ipcRenderer.invoke('customer:ledger', id),
  },

  // ── Sale ──
  sale: {
    getAll: () => ipcRenderer.invoke('sale:getAll'),
    getById: (id) => ipcRenderer.invoke('sale:getById', id),
    getByCustomer: (customerId) =>
      ipcRenderer.invoke('sale:getByCustomer', customerId),
    getByInvoiceNumber: (invoiceNumber) =>
      ipcRenderer.invoke('sale:getByInvoiceNumber', invoiceNumber),
    create: (data) => ipcRenderer.invoke('sale:create', data),
    update: (id, data) => ipcRenderer.invoke('sale:update', id, data),
    updateInvoiceStatus: (id, status) =>
      ipcRenderer.invoke('sale:updateInvoiceStatus', id, status),
    delete: (id) => ipcRenderer.invoke('sale:delete', id),
    search: (term) => ipcRenderer.invoke('sale:search', term),
    getItems: (saleId) => ipcRenderer.invoke('sale:getItems', saleId),
  },

  // ── Payment ──
  payment: {
    getAll: () => ipcRenderer.invoke('payment:getAll'),
    getById: (id) => ipcRenderer.invoke('payment:getById', id),
    getByCustomer: (customerId) =>
      ipcRenderer.invoke('payment:getByCustomer', customerId),
    getBySale: (saleId) =>
      ipcRenderer.invoke('payment:getBySale', saleId),
    create: (data) => ipcRenderer.invoke('payment:create', data),
    update: (id, data) => ipcRenderer.invoke('payment:update', id, data),
    delete: (id) => ipcRenderer.invoke('payment:delete', id),
    getCustomerBalance: (customerId) =>
      ipcRenderer.invoke('payment:getCustomerBalance', customerId),
  },

  // ── Expense ──
  expense: {
    getAll: () => ipcRenderer.invoke('expense:getAll'),
    getById: (id) => ipcRenderer.invoke('expense:getById', id),
    getByCategory: (category) =>
      ipcRenderer.invoke('expense:getByCategory', category),
    create: (data) => ipcRenderer.invoke('expense:create', data),
    update: (id, data) => ipcRenderer.invoke('expense:update', id, data),
    delete: (id) => ipcRenderer.invoke('expense:delete', id),
    getSummary: (start, end) =>
      ipcRenderer.invoke('expense:getSummary', start, end),
  },

  // ── Product ──
  product: {
    getAll: () => ipcRenderer.invoke('product:getAll'),
    getById: (id) => ipcRenderer.invoke('product:getById', id),
    create: (data) => ipcRenderer.invoke('product:create', data),
    update: (id, data) => ipcRenderer.invoke('product:update', id, data),
    delete: (id) => ipcRenderer.invoke('product:delete', id),
  },

  // ── Reports ──
  report: {
    getDashboardSummary: (period) =>
      ipcRenderer.invoke('report:getDashboardSummary', period),
    getSalesReport: (period) =>
      ipcRenderer.invoke('report:getSalesReport', period),
    getPaymentsReport: (period) =>
      ipcRenderer.invoke('report:getPaymentsReport', period),
    getExpensesReport: (period) =>
      ipcRenderer.invoke('report:getExpensesReport', period),
    getOutstandingReport: () =>
      ipcRenderer.invoke('report:getOutstandingReport'),
  },

  // ── Export ──
  exportToExcel: (reportData) =>
    ipcRenderer.invoke('exportToExcel', reportData),

  exportToPDF: (payload) =>
    ipcRenderer.invoke('export-to-pdf', payload),

  // ── File ──
  file: {
    export: (data) => ipcRenderer.invoke('file:export', data),
    backup: () => ipcRenderer.invoke('file:backup'),
    restore: (path) => ipcRenderer.invoke('file:restore', path),
  },

  // ── Backup & Restore ──
  backup: {
    create: () => ipcRenderer.invoke('backup:create'),
    restore: () => ipcRenderer.invoke('backup:restore'),
    chooseRestoreFile: () => ipcRenderer.invoke('backup:chooseRestoreFile'),
    restoreFromPath: (filePath) => ipcRenderer.invoke('backup:restoreFromPath', filePath),
    restartApp: () => ipcRenderer.invoke('backup:restartApp'),
    databasePath: () => ipcRenderer.invoke('backup:getDatabasePath'),
  },

  // ── Thermal Printer ──
  thermalPrint: (html) => ipcRenderer.invoke('thermal-print', html),
  thermalPrintPdf: (html) => ipcRenderer.invoke('thermal-print-pdf', html),
});