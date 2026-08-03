import databaseConnection from '../database/databaseConnection.js';

/**
 * Generates the next sequential invoice number for the current year.
 * Format: INV-YYYY-000001
 *
 * This function is the ONLY place that increments invoice_sequence.
 * No migration, no seeding, no other code should write to this table.
 */
export function generateNextInvoiceNumber() {
  const currentYear = new Date().getFullYear();
  const nextSequenceNumber = getAndIncrementSequenceForYear(currentYear);
  return buildInvoiceNumber(currentYear, nextSequenceNumber);
}

function getAndIncrementSequenceForYear(year) {
  const existingSequenceRecord = databaseConnection.prepare(
    'SELECT last_number FROM invoice_sequence WHERE year = ?'
  ).get(year);

  let nextSequenceNumber;
  if (!existingSequenceRecord) {
    nextSequenceNumber = 1;
    databaseConnection.prepare(
      'INSERT INTO invoice_sequence (year, last_number) VALUES (?, ?)'
    ).run(year, nextSequenceNumber);
  } else {
    nextSequenceNumber = existingSequenceRecord.last_number + 1;
    databaseConnection.prepare(
      'UPDATE invoice_sequence SET last_number = ? WHERE year = ?'
    ).run(nextSequenceNumber, year);
  }

  return nextSequenceNumber;
}

function buildInvoiceNumber(year, sequenceNumber) {
  return `INV-${year}-${String(sequenceNumber).padStart(6, '0')}`;
}