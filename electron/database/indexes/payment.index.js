import databaseConnection from '../databaseConnection.js';

export function createPaymentIndexes() {
  databaseConnection.exec(`
    CREATE INDEX IF NOT EXISTS idx_payments_customer_id ON payments(customer_id);
    CREATE INDEX IF NOT EXISTS idx_payments_payment_date ON payments(payment_date);
    CREATE INDEX IF NOT EXISTS idx_payments_method ON payments(payment_method);
  `);
}