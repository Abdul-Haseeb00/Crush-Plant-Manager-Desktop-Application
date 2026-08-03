// electron/database/invoiceSequence.js
import databaseConnection from './databaseConnection.js';

export function synchronizeInvoiceSequence() {
  const currentYear = new Date().getFullYear();
  const maxSeq = databaseConnection.prepare(`
    SELECT MAX(CAST(SUBSTR(invoice_number, 14) AS INTEGER)) as maxSeq
    FROM sales WHERE invoice_number LIKE 'INV-' || ? || '-%'
  `).get(currentYear)?.maxSeq || 0;

  if (maxSeq === 0) return;

  const stored = databaseConnection.prepare('SELECT last_number FROM invoice_sequence WHERE year = ?').get(currentYear);
  const storedSeq = stored ? stored.last_number : 0;

  if (maxSeq > storedSeq) {
    databaseConnection.prepare(`
      INSERT INTO invoice_sequence (year, last_number) VALUES (?, ?)
      ON CONFLICT(year) DO UPDATE SET last_number = excluded.last_number
    `).run(currentYear, maxSeq);
    console.log(`[DB] Invoice sequence synchronized: ${currentYear} → ${maxSeq}`);
  }
}