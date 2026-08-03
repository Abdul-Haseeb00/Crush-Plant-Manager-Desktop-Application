// electron/database/databaseSchema.js
import databaseConnection from './databaseConnection.js';

// ═══════════════════════════════════════════════════════════════════
// Constants
// ═══════════════════════════════════════════════════════════════════

const INVOICE_STATUS_UNPAID = 'UNPAID';
const INVOICE_STATUS_PARTIALLY_PAID = 'PARTIALLY_PAID';
const INVOICE_STATUS_PAID = 'PAID';

const VALID_INVOICE_STATUSES = [
  INVOICE_STATUS_UNPAID,
  INVOICE_STATUS_PARTIALLY_PAID,
  INVOICE_STATUS_PAID,
];

const VALID_PAYMENT_METHODS = ['cash', 'bank_transfer', 'cheque'];
const VALID_EXPENSE_CATEGORIES = ['fuel', 'maintenance', 'labor', 'utility', 'rent', 'other'];
const VALID_PRODUCT_CATEGORIES = ['aggregate', 'base', 'powder'];

const DEFAULT_PRODUCTS = [
  { name: 'Crush 20mm', category: 'aggregate', pricePerTrolley: 3500, pricePerTon: 1400 },
  { name: 'Crush 10mm', category: 'aggregate', pricePerTrolley: 3600, pricePerTon: 1450 },
  { name: 'Khaka', category: 'base', pricePerTrolley: 2800, pricePerTon: 1100 },
  { name: 'GSB', category: 'base', pricePerTrolley: 2600, pricePerTon: 1000 },
  { name: 'Sub-base', category: 'base', pricePerTrolley: 2400, pricePerTon: 950 },
  { name: 'Stone Dust', category: 'powder', pricePerTrolley: 2000, pricePerTon: 800 },
];

// ═══════════════════════════════════════════════════════════════════
// Public API
// ═══════════════════════════════════════════════════════════════════

export function initializeDatabaseSchema() {
  try {
    createDatabaseTables();
    runSchemaMigrations();
    synchronizeInvoiceSequence();
    seedDefaultReferenceData();
    console.log('[DB] Schema initialization completed successfully.');
  } catch (error) {
    console.error('[DB] Schema initialization failed:', error.message);
    throw error;
  }
}

// ═══════════════════════════════════════════════════════════════════
// Phase 1: Create Tables
// ═══════════════════════════════════════════════════════════════════

function createDatabaseTables() {
  createCustomersTable();
  createSalesTable();
  createPaymentsTable();
  createPaymentAllocationsTable();
  createExpensesTable();
  createProductsTable();
  createPriceHistoryTable();
  createSaleItemsTable();
  createInvoiceSequenceTable();
}

function createCustomersTable() {
  databaseConnection.exec(`
    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      site_name TEXT,
      address TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
}

function createSalesTable() {
  databaseConnection.exec(`
    CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_number TEXT UNIQUE,
      customer_id INTEGER NOT NULL,
      sale_date DATE NOT NULL,
      subtotal REAL DEFAULT 0,
      total_trolley_rent REAL DEFAULT 0,
      total_amount REAL NOT NULL,
      trolley_rent REAL DEFAULT 0,
      amount_paid_at_sale REAL DEFAULT 0,
      invoice_status TEXT CHECK(invoice_status IN (${VALID_INVOICE_STATUSES.map(s => `'${s}'`).join(', ')})),
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers(id)
    )
  `);
}

function createPaymentsTable() {
  databaseConnection.exec(`
    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      sale_id INTEGER REFERENCES sales(id),
      amount REAL NOT NULL,
      payment_method TEXT NOT NULL CHECK(payment_method IN (${VALID_PAYMENT_METHODS.map(m => `'${m}'`).join(', ')})),
      payment_date DATE NOT NULL,
      reference_number TEXT,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers(id)
    )
  `);
}

function createPaymentAllocationsTable() {
  databaseConnection.exec(`
    CREATE TABLE IF NOT EXISTS payment_allocations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      payment_id INTEGER NOT NULL,
      sale_id INTEGER NOT NULL,
      allocated_amount REAL NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (payment_id) REFERENCES payments(id) ON DELETE CASCADE,
      FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE
    )
  `);
}

function createExpensesTable() {
  databaseConnection.exec(`
    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      description TEXT NOT NULL,
      category TEXT NOT NULL CHECK(category IN (${VALID_EXPENSE_CATEGORIES.map(c => `'${c}'`).join(', ')})),
      expense_date DATE NOT NULL,
      amount REAL NOT NULL,
      payment_method TEXT NOT NULL CHECK(payment_method IN ('cash', 'bank_transfer', 'cheque', 'vendor_credit')),
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
}

function createProductsTable() {
  databaseConnection.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL CHECK(category IN (${VALID_PRODUCT_CATEGORIES.map(c => `'${c}'`).join(', ')})),
      price_per_trolley REAL NOT NULL,
      price_per_ton REAL NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
}

function createPriceHistoryTable() {
  databaseConnection.exec(`
    CREATE TABLE IF NOT EXISTS price_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      old_price_per_trolley REAL,
      new_price_per_trolley REAL NOT NULL,
      old_price_per_ton REAL,
      new_price_per_ton REAL NOT NULL,
      reason TEXT NOT NULL,
      changed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (product_id) REFERENCES products(id)
    )
  `);
}

// UPDATED sale_items table for new business model
function createSaleItemsTable() {
  databaseConnection.exec(`
    CREATE TABLE IF NOT EXISTS sale_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sale_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity REAL NOT NULL,
      price_per_product REAL NOT NULL,          -- selling price per unit
      trolley_rent_per_product REAL DEFAULT 0,  -- rent per product (not per trolley)
      product_total REAL NOT NULL,              -- quantity * price_per_product
      trolley_rent_total REAL NOT NULL,         -- quantity * trolley_rent_per_product
      line_total REAL NOT NULL,                 -- product_total + trolley_rent_total
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT
    )
  `);
  databaseConnection.exec(`
    CREATE INDEX IF NOT EXISTS idx_sale_items_sale_id ON sale_items(sale_id)
  `);
}

function createInvoiceSequenceTable() {
  databaseConnection.exec(`
    CREATE TABLE IF NOT EXISTS invoice_sequence (
      year INTEGER PRIMARY KEY,
      last_number INTEGER NOT NULL DEFAULT 0
    )
  `);
}

// ═══════════════════════════════════════════════════════════════════
// Phase 2: Run Migrations
// ═══════════════════════════════════════════════════════════════════

function runSchemaMigrations() {
  migrateSalesTableForInvoices();
  migratePaymentsTableForSaleId();
  migrateExistingPaymentsToAllocations();
  migrateMultiProductSchema();
  migrateNormalizedSalesSchema();      // removes product columns from sales
  migrateSaleItemsNewColumns();        // migrates sale_items to new columns
  migrateDropStaleCalculatedColumns();
  migrateSearchIndexes();
}

// ── Migration 2.1: Sales Table Invoice Columns ──
function migrateSalesTableForInvoices() {
  const salesColumnNames = getColumnNamesForTable('sales');

  // If the table is already normalized (no product_type), skip this ancient migration.
  if (!salesColumnNames.includes('product_type')) {
    console.log('[DB] Sales table already normalized, skipping legacy invoice migration.');
    return;
  }

  const hasInvoiceColumns =
    salesColumnNames.includes('invoice_number') &&
    salesColumnNames.includes('invoice_date') &&
    salesColumnNames.includes('invoice_status');

  if (hasInvoiceColumns) return;

  const existingSalesCount = getRowCountForTable('sales');

  if (existingSalesCount === 0) {
    recreateEmptySalesTableWithInvoiceSupport();
    return;
  }

  migratePopulatedSalesTableWithInvoiceSupport();
}

function getColumnNamesForTable(tableName) {
  const columnInfo = databaseConnection.prepare(`PRAGMA table_info(${tableName})`).all();
  return columnInfo.map((column) => column.name);
}

function getRowCountForTable(tableName) {
  const result = databaseConnection.prepare(`SELECT COUNT(*) as count FROM ${tableName}`).get();
  return result.count;
}

function recreateEmptySalesTableWithInvoiceSupport() {
  databaseConnection.exec('DROP TABLE IF EXISTS sales');
  databaseConnection.exec(`
    CREATE TABLE sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      product_type TEXT NOT NULL,
      trolley_quantity REAL NOT NULL,
      price_per_trolley REAL NOT NULL,
      total_amount REAL NOT NULL,
      trolley_rent REAL DEFAULT 0,
      amount_paid_at_sale REAL DEFAULT 0,
      sale_date DATE NOT NULL,
      notes TEXT,
      invoice_number TEXT UNIQUE,
      invoice_date DATE,
      invoice_status TEXT CHECK(invoice_status IN (${VALID_INVOICE_STATUSES.map(s => `'${s}'`).join(', ')})),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers(id)
    )
  `);
}

function migratePopulatedSalesTableWithInvoiceSupport() {
  databaseConnection.exec(`
    CREATE TABLE sales_new (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      product_type TEXT NOT NULL,
      trolley_quantity REAL NOT NULL,
      price_per_trolley REAL NOT NULL,
      total_amount REAL NOT NULL,
      trolley_rent REAL DEFAULT 0,
      amount_paid_at_sale REAL DEFAULT 0,
      sale_date DATE NOT NULL,
      notes TEXT,
      invoice_number TEXT UNIQUE,
      invoice_date DATE,
      invoice_status TEXT CHECK(invoice_status IN (${VALID_INVOICE_STATUSES.map(s => `'${s}'`).join(', ')})),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers(id)
    );

    INSERT INTO sales_new (
      id, customer_id, product_type, trolley_quantity, price_per_trolley,
      total_amount, trolley_rent, amount_paid_at_sale, sale_date, notes, created_at
    )
    SELECT 
      id, customer_id, product_type, trolley_quantity, price_per_trolley,
      total_amount, trolley_rent, amount_paid_at_sale, sale_date, notes, created_at
    FROM sales;

    DROP TABLE sales;
    ALTER TABLE sales_new RENAME TO sales;
  `);

  assignInvoiceNumbersToExistingSales();
}

function assignInvoiceNumbersToExistingSales() {
  const salesMissingInvoiceNumbers = databaseConnection.prepare(`
    SELECT id, sale_date, amount_paid_at_sale, total_amount 
    FROM sales 
    WHERE invoice_number IS NULL
  `).all();

  if (salesMissingInvoiceNumbers.length === 0) return;

  const currentYear = new Date().getFullYear();
  let highestAssignedSequence = 0;

  const updateSaleInvoiceStatement = databaseConnection.prepare(`
    UPDATE sales 
    SET invoice_number = ?, invoice_date = ?, invoice_status = ?
    WHERE id = ?
  `);

  for (const sale of salesMissingInvoiceNumbers) {
    const sequenceNumber = sale.id;
    const invoiceNumber = buildInvoiceNumber(currentYear, sequenceNumber);
    const invoiceStatus = determineInvoiceStatus(sale.amount_paid_at_sale || 0, sale.total_amount);

    updateSaleInvoiceStatement.run(invoiceNumber, sale.sale_date, invoiceStatus, sale.id);

    if (sequenceNumber > highestAssignedSequence) {
      highestAssignedSequence = sequenceNumber;
    }
  }

  if (highestAssignedSequence > 0) {
    databaseConnection.prepare(`
      INSERT INTO invoice_sequence (year, last_number) VALUES (?, ?)
      ON CONFLICT(year) DO UPDATE SET last_number = excluded.last_number
    `).run(currentYear, highestAssignedSequence);
  }
}

function buildInvoiceNumber(year, sequenceNumber) {
  return `INV-${year}-${String(sequenceNumber).padStart(6, '0')}`;
}

function determineInvoiceStatus(amountPaidAtSale, totalAmount) {
  const amountPaid = amountPaidAtSale || 0;
  if (amountPaid === 0) return INVOICE_STATUS_UNPAID;
  if (amountPaid < totalAmount) return INVOICE_STATUS_PARTIALLY_PAID;
  return INVOICE_STATUS_PAID;
}

// ── Migration 2.2: Payments Table Sale ID ──
function migratePaymentsTableForSaleId() {
  const paymentColumnNames = getColumnNamesForTable('payments');
  if (paymentColumnNames.includes('sale_id')) return;
  databaseConnection.exec(`ALTER TABLE payments ADD COLUMN sale_id INTEGER REFERENCES sales(id)`);
}

// ── Migration 2.3: Existing Payments to Allocations ──
function migrateExistingPaymentsToAllocations() {
  const existingAllocationCount = databaseConnection.prepare(
    'SELECT COUNT(*) as count FROM payment_allocations'
  ).get().count;
  if (existingAllocationCount > 0) return;

  databaseConnection.exec(`
    INSERT INTO payment_allocations (payment_id, sale_id, allocated_amount)
    SELECT id, sale_id, amount
    FROM payments
    WHERE sale_id IS NOT NULL
  `);
}

// ── Migration 2.4: Multi-Product Schema ──
function migrateMultiProductSchema() {
  databaseConnection.exec('DROP TABLE IF EXISTS sales_new');

  const salesColumnNames = getColumnNamesForTable('sales');

  addColumnToTableIfMissing('sales', 'subtotal', 'REAL DEFAULT 0');
  addColumnToTableIfMissing('sales', 'total_trolley_rent', 'REAL DEFAULT 0');

  const needsTableRecreate = salesColumnNames.some((columnName) => {
    const isLegacyProductColumn = ['product_type', 'trolley_quantity', 'price_per_trolley'].includes(columnName);
    if (!isLegacyProductColumn) return false;
    return isColumnNotNull('sales', columnName);
  });

  if (!needsTableRecreate) return;

  recreateSalesTableWithRelaxedProductConstraints();
}

function addColumnToTableIfMissing(tableName, columnName, columnType) {
  const existingColumnNames = getColumnNamesForTable(tableName);
  if (existingColumnNames.includes(columnName)) return;
  databaseConnection.exec(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${columnType}`);
}

function isColumnNotNull(tableName, columnName) {
  const columnInfo = databaseConnection.prepare(`PRAGMA table_info(${tableName})`).all();
  const targetColumn = columnInfo.find((column) => column.name === columnName);
  return targetColumn ? targetColumn.notnull === 1 : false;
}

function recreateSalesTableWithRelaxedProductConstraints() {
  databaseConnection.exec(`
    CREATE TABLE sales_new (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      product_type TEXT,
      trolley_quantity REAL,
      price_per_trolley REAL,
      subtotal REAL DEFAULT 0,
      total_trolley_rent REAL DEFAULT 0,
      total_amount REAL NOT NULL,
      trolley_rent REAL DEFAULT 0,
      amount_paid_at_sale REAL DEFAULT 0,
      sale_date DATE NOT NULL,
      notes TEXT,
      invoice_number TEXT UNIQUE,
      invoice_date DATE,
      invoice_status TEXT CHECK(invoice_status IN (${VALID_INVOICE_STATUSES.map(s => `'${s}'`).join(', ')})),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers(id)
    );

    INSERT INTO sales_new (
      id, customer_id, product_type, trolley_quantity, price_per_trolley,
      subtotal, total_trolley_rent, total_amount, trolley_rent,
      amount_paid_at_sale, sale_date, notes,
      invoice_number, invoice_date, invoice_status, created_at
    )
    SELECT 
      id, customer_id, product_type, trolley_quantity, price_per_trolley,
      COALESCE(subtotal, 0), COALESCE(total_trolley_rent, 0), total_amount, trolley_rent,
      amount_paid_at_sale, sale_date, notes, invoice_number, invoice_date, invoice_status, created_at
    FROM sales;

    DROP TABLE sales;
    ALTER TABLE sales_new RENAME TO sales;
  `);
}

// ── Migration: Normalize sales table (remove legacy product columns) ──
function migrateNormalizedSalesSchema() {
  const salesCols = getColumnNamesForTable('sales');

  if (!salesCols.includes('product_type') &&
      !salesCols.includes('trolley_quantity') &&
      !salesCols.includes('price_per_trolley')) {
    console.log('[DB] Sales table already fully normalized.');
    return;
  }

  databaseConnection.exec(`
    CREATE TABLE IF NOT EXISTS sales_normalized (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_number TEXT UNIQUE,
      customer_id INTEGER NOT NULL,
      sale_date DATE NOT NULL,
      subtotal REAL DEFAULT 0,
      total_trolley_rent REAL DEFAULT 0,
      total_amount REAL NOT NULL,
      trolley_rent REAL DEFAULT 0,
      amount_paid_at_sale REAL DEFAULT 0,
      invoice_status TEXT CHECK(invoice_status IN (${VALID_INVOICE_STATUSES.map(s => `'${s}'`).join(', ')})),
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers(id)
    )
  `);

  const normalizedCount = getRowCountForTable('sales_normalized');
  if (normalizedCount === 0) {
    databaseConnection.exec(`
      INSERT INTO sales_normalized
        (invoice_number, customer_id, sale_date, subtotal, total_trolley_rent,
         total_amount, trolley_rent, amount_paid_at_sale, invoice_status, notes, created_at)
      SELECT
        invoice_number, customer_id, sale_date,
        COALESCE(subtotal, 0), COALESCE(total_trolley_rent, 0),
        total_amount, COALESCE(trolley_rent, 0),
        COALESCE(amount_paid_at_sale, 0), invoice_status, notes, created_at
      FROM sales
    `);

    databaseConnection.exec('DROP TABLE sales');
    databaseConnection.exec('ALTER TABLE sales_normalized RENAME TO sales');
  }

  // remove legacy columns from sales if they somehow remain
  const finalSalesCols = getColumnNamesForTable('sales');
  if (finalSalesCols.includes('product_type')) databaseConnection.exec('ALTER TABLE sales DROP COLUMN product_type');
  if (finalSalesCols.includes('trolley_quantity')) databaseConnection.exec('ALTER TABLE sales DROP COLUMN trolley_quantity');
  if (finalSalesCols.includes('price_per_trolley')) databaseConnection.exec('ALTER TABLE sales DROP COLUMN price_per_trolley');
  if (finalSalesCols.includes('invoice_date')) databaseConnection.exec('ALTER TABLE sales DROP COLUMN invoice_date');
}

// ── NEW Migration: Refactor sale_items columns to the new business model ──
function migrateSaleItemsNewColumns() {
  const itemsCols = getColumnNamesForTable('sale_items');

  // If price_per_product exists, migration is done
  if (itemsCols.includes('price_per_product')) return;

  // Add new columns
  if (!itemsCols.includes('price_per_product')) {
    databaseConnection.exec('ALTER TABLE sale_items ADD COLUMN price_per_product REAL NOT NULL DEFAULT 0');
  }
  if (!itemsCols.includes('trolley_rent_per_product')) {
    databaseConnection.exec('ALTER TABLE sale_items ADD COLUMN trolley_rent_per_product REAL DEFAULT 0');
  }
  if (!itemsCols.includes('product_total')) {
    databaseConnection.exec('ALTER TABLE sale_items ADD COLUMN product_total REAL NOT NULL DEFAULT 0');
  }
  if (!itemsCols.includes('trolley_rent_total')) {
    databaseConnection.exec('ALTER TABLE sale_items ADD COLUMN trolley_rent_total REAL NOT NULL DEFAULT 0');
  }

  // Migrate data from old columns
  databaseConnection.exec(`
    UPDATE sale_items
    SET price_per_product = COALESCE(price_per_trolley, 0),
        trolley_rent_per_product = COALESCE(trolley_rent, 0),
        product_total = COALESCE(price_per_trolley, 0) * quantity,
        trolley_rent_total = COALESCE(trolley_rent, 0) * quantity,
        line_total = (COALESCE(price_per_trolley, 0) * quantity) + (COALESCE(trolley_rent, 0) * quantity)
  `);

  // Drop old columns (SQLite workaround: recreate table, but we'll just drop if possible)
  if (itemsCols.includes('price_per_trolley')) {
    try { databaseConnection.exec('ALTER TABLE sale_items DROP COLUMN price_per_trolley'); } catch (e) { /* ignore */ }
  }
  if (itemsCols.includes('trolley_quantity')) {
    try { databaseConnection.exec('ALTER TABLE sale_items DROP COLUMN trolley_quantity'); } catch (e) { /* ignore */ }
  }
  if (itemsCols.includes('trolley_rent')) {
    // We already used it; drop if possible
    try { databaseConnection.exec('ALTER TABLE sale_items DROP COLUMN trolley_rent'); } catch (e) { /* ignore */ }
  }
  console.log('[DB] Sale items migrated to new column names.');
}

// ── Migration 2.6: Drop Stale Calculated Columns ──
function migrateDropStaleCalculatedColumns() {
  const salesColumnNames = getColumnNamesForTable('sales');
  const staleCalculatedColumns = ['total_paid', 'balance_due'];
  for (const columnName of staleCalculatedColumns) {
    if (!salesColumnNames.includes(columnName)) continue;
    try {
      databaseConnection.exec(`ALTER TABLE sales DROP COLUMN ${columnName}`);
      console.log(`[DB] Dropped stale calculated column: ${columnName}`);
    } catch (error) {
      console.warn(`[DB] Could not drop column ${columnName}:`, error.message);
    }
  }
}

// ── Migration 2.7: Search Indexes ──
function migrateSearchIndexes() {
  databaseConnection.exec(`
    CREATE INDEX IF NOT EXISTS idx_customers_name ON customers(name);
    CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers(phone)
  `);
  databaseConnection.exec(`
    CREATE INDEX IF NOT EXISTS idx_sales_invoice_number ON sales(invoice_number);
    CREATE INDEX IF NOT EXISTS idx_sales_customer_id ON sales(customer_id);
    CREATE INDEX IF NOT EXISTS idx_sales_sale_date ON sales(sale_date);
    CREATE INDEX IF NOT EXISTS idx_sales_customer_invoice ON sales(customer_id, invoice_number)
  `);
  databaseConnection.exec(`
    CREATE INDEX IF NOT EXISTS idx_payments_customer_id ON payments(customer_id);
    CREATE INDEX IF NOT EXISTS idx_payments_payment_date ON payments(payment_date);
    CREATE INDEX IF NOT EXISTS idx_payments_method ON payments(payment_method)
  `);
  databaseConnection.exec(`
    CREATE INDEX IF NOT EXISTS idx_products_name ON products(name);
    CREATE INDEX IF NOT EXISTS idx_products_category ON products(category)
  `);
  console.log('[DB] Search indexes created/verified.');
}

// ═══════════════════════════════════════════════════════════════════
// Phase 3: Synchronize Invoice Sequence
// ═══════════════════════════════════════════════════════════════════

function synchronizeInvoiceSequence() {
  const currentYear = new Date().getFullYear();
  const highestSequenceFromSales = findHighestInvoiceSequenceInSales(currentYear);
  if (highestSequenceFromSales === 0) return;

  const currentSequenceRecord = databaseConnection.prepare(
    'SELECT last_number FROM invoice_sequence WHERE year = ?'
  ).get(currentYear);

  const storedSequence = currentSequenceRecord ? currentSequenceRecord.last_number : 0;

  if (highestSequenceFromSales > storedSequence) {
    databaseConnection.prepare(`
      INSERT INTO invoice_sequence (year, last_number) VALUES (?, ?)
      ON CONFLICT(year) DO UPDATE SET last_number = excluded.last_number
    `).run(currentYear, highestSequenceFromSales);
    console.log(`[DB] Invoice sequence synchronized: ${currentYear} → ${highestSequenceFromSales}`);
  }
}

function findHighestInvoiceSequenceInSales(year) {
  const result = databaseConnection.prepare(`
    SELECT MAX(CAST(SUBSTR(invoice_number, 14) AS INTEGER)) as maxSequence
    FROM sales
    WHERE invoice_number LIKE ?
  `).get(`INV-${year}-%`);
  return result?.maxSequence || 0;
}

// ═══════════════════════════════════════════════════════════════════
// Phase 4: Seed Default Reference Data
// ═══════════════════════════════════════════════════════════════════

function seedDefaultReferenceData() {
  const existingProductCount = databaseConnection.prepare(
    'SELECT COUNT(*) as count FROM products'
  ).get().count;
  if (existingProductCount > 0) return;

  const insertProductStatement = databaseConnection.prepare(`
    INSERT INTO products (name, category, price_per_trolley, price_per_ton)
    VALUES (?, ?, ?, ?)
  `);

  const seedTransaction = databaseConnection.transaction((products) => {
    for (const product of products) {
      insertProductStatement.run(
        product.name,
        product.category,
        product.pricePerTrolley,
        product.pricePerTon
      );
    }
  });

  seedTransaction(DEFAULT_PRODUCTS);
  console.log(`[DB] Seeded ${DEFAULT_PRODUCTS.length} default products.`);
}