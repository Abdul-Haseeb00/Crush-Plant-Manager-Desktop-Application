// electron/ipc/registerHandlers.js
import { registerCustomerHandlers } from './customer.handler.js';
import { registerSaleHandlers } from './sale.handler.js';
import { registerPaymentHandlers } from './payment.handler.js';
import { registerExpenseHandlers } from './expense.handler.js';
import { registerProductHandlers } from './product.handler.js';
import { registerReportIpc } from './report.handler.js';
import { registerExcelExportHandler } from './excelExport.handler.js';
import { registerSearchIpcHandlers } from './search.ipc.js';
import { registerBackupIpcHandlers } from './backup.ipc.js';

export const registerAllIpcHandlers = (mainWindow) => {
  registerCustomerHandlers();
  registerSaleHandlers();
  registerPaymentHandlers();
  registerExpenseHandlers();
  registerProductHandlers();
  registerReportIpc();
  registerExcelExportHandler();
  registerSearchIpcHandlers();
  registerBackupIpcHandlers(mainWindow);   // only here, once
};