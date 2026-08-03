// electron/database/initializeDatabase.js
import databaseConnection from './databaseConnection.js';

// Schema modules
import { createCustomersTable } from './schema/customer.schema.js';
import { createSalesTable } from './schema/sale.schema.js';
import { createSaleItemsTable } from './schema/saleItem.schema.js';
import { createPaymentsTable } from './schema/payment.schema.js';
import { createPaymentAllocationsTable } from './schema/paymentAllocation.schema.js';
import { createExpensesTable } from './schema/expense.schema.js';
import { createProductsTable } from './schema/product.schema.js';
import { createPriceHistoryTable } from './schema/priceHistory.schema.js';
import { createInvoiceSequenceTable } from './schema/invoiceSequence.schema.js';

// Migration modules
import { migrateSalesTableForInvoices, migrateMultiProductSchema, migrateNormalizedSalesSchema } from './migrations/sale.migration.js';
import { migrateSaleItemsNewColumns } from './migrations/saleItem.migration.js';
import { migratePaymentsTableForSaleId, migrateExistingPaymentsToAllocations } from './migrations/payment.migration.js';
import { addBusinessDateColumns } from './migrations/add-business-date.migration.js';
import { migrateProductRenamePricePerTon, migratePriceHistoryRenameColumns } from './migrations/product.migration.js';
import { addExpenseCategories } from './migrations/addExpenseCategories.migration.js';

// Index modules
import { createCustomerIndexes } from './indexes/customer.index.js';
import { createSaleIndexes } from './indexes/sale.index.js';
import { createPaymentIndexes } from './indexes/payment.index.js';
import { createProductIndexes } from './indexes/product.index.js';

// Seeds
import { seedDefaultProducts } from './seeds/product.seed.js';

// Invoice sequence
import { synchronizeInvoiceSequence } from './invoiceSequence.js';

export function initializeDatabaseSchema() {
  try {
    // 1. Create tables
    createCustomersTable();
    createProductsTable();
    createSalesTable();
    createSaleItemsTable();
    createPaymentsTable();
    createPaymentAllocationsTable();
    createExpensesTable();
    createPriceHistoryTable();
    createInvoiceSequenceTable();

    // 2. Run migrations (order is critical)
    migrateSalesTableForInvoices();          // legacy invoice columns
    migratePaymentsTableForSaleId();         // add sale_id to payments
    migrateExistingPaymentsToAllocations();  // populate payment_allocations
    migrateMultiProductSchema();             // relax product constraints
    migrateNormalizedSalesSchema();          // remove legacy product columns from sales
    migrateSaleItemsNewColumns();            // rename columns in sale_items
    addBusinessDateColumns();                // add business_date to transactional tables
    migrateProductRenamePricePerTon();       // rename price_per_ton → price_per_dumper
    migratePriceHistoryRenameColumns();      // update price_history columns
    addExpenseCategories();                  // allow kitchen & extra categories

    // 3. Drop stale calculated columns (if any)
    dropStaleCalculatedColumns();

    // 4. Create indexes
    createCustomerIndexes();
    createSaleIndexes();
    createPaymentIndexes();
    createProductIndexes();

    // 5. Seed default products (if empty)
    seedDefaultProducts();

    // 6. Synchronize invoice sequence
    synchronizeInvoiceSequence();

    console.log('[DB] Schema initialization completed successfully.');
  } catch (error) {
    console.error('[DB] Schema initialization failed:', error.message);
    throw error;
  }
}

function dropStaleCalculatedColumns() {
  const cols = databaseConnection.prepare(`PRAGMA table_info(sales)`).all().map(c => c.name);
  for (const col of ['total_paid', 'balance_due']) {
    if (cols.includes(col)) {
      try { databaseConnection.exec(`ALTER TABLE sales DROP COLUMN ${col}`); } catch {}
    }
  }
}