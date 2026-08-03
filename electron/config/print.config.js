// electron/config/print.config.js
import { app } from 'electron';
const isProduction = app.isPackaged;

export default {
  environment: isProduction ? 'production' : 'development',
  silentPrinting: isProduction,
  enablePdfTesting: true,
  printerName: '',
  paperWidth: '80mm',
};