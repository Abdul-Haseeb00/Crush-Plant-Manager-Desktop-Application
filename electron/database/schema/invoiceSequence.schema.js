import databaseConnection from '../databaseConnection.js';

export function createInvoiceSequenceTable() {
  databaseConnection.exec(`
    CREATE TABLE IF NOT EXISTS invoice_sequence (
      year INTEGER PRIMARY KEY,
      last_number INTEGER NOT NULL DEFAULT 0
    )
  `);
}