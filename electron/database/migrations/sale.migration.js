import databaseConnection from '../databaseConnection.js';
import { INVOICE_STATUS_UNPAID, INVOICE_STATUS_PARTIALLY_PAID, INVOICE_STATUS_PAID, VALID_INVOICE_STATUSES } from '../constants.js';

function getColumnNamesForTable(tableName) {
  return databaseConnection.prepare(`PRAGMA table_info(${tableName})`).all().map(c => c.name);
}

function getRowCountForTable(tableName) {
  return databaseConnection.prepare(`SELECT COUNT(*) as count FROM ${tableName}`).get().count;
}

function isColumnNotNull(tableName, columnName) {
  const info = databaseConnection.prepare(`PRAGMA table_info(${tableName})`).all();
  const col = info.find(c => c.name === columnName);
  return col ? col.notnull === 1 : false;
}

function buildInvoiceNumber(year, seq) {
  return `INV-${year}-${String(seq).padStart(6, '0')}`;
}

function determineInvoiceStatus(paid, total) {
  if (paid === 0) return INVOICE_STATUS_UNPAID;
  if (paid < total) return INVOICE_STATUS_PARTIALLY_PAID;
  return INVOICE_STATUS_PAID;
}

export function migrateSalesTableForInvoices() {
  const cols = getColumnNamesForTable('sales');
  if (!cols.includes('product_type')) {
    console.log('[DB] Sales table already normalized, skipping legacy invoice migration.');
    return;
  }

  const hasInvoiceCols = cols.includes('invoice_number') && cols.includes('invoice_date') && cols.includes('invoice_status');
  if (hasInvoiceCols) return;

  const count = getRowCountForTable('sales');
  if (count === 0) {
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
    return;
  }

  // Migrate populated table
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
  const sales = databaseConnection.prepare(`SELECT id, sale_date, amount_paid_at_sale, total_amount FROM sales WHERE invoice_number IS NULL`).all();
  if (sales.length === 0) return;

  const currentYear = new Date().getFullYear();
  let highestSeq = 0;
  const update = databaseConnection.prepare(`UPDATE sales SET invoice_number = ?, invoice_date = ?, invoice_status = ? WHERE id = ?`);

  for (const sale of sales) {
    const seq = sale.id;
    const inv = buildInvoiceNumber(currentYear, seq);
    const status = determineInvoiceStatus(sale.amount_paid_at_sale || 0, sale.total_amount);
    update.run(inv, sale.sale_date, status, sale.id);
    if (seq > highestSeq) highestSeq = seq;
  }

  if (highestSeq > 0) {
    databaseConnection.prepare(`INSERT INTO invoice_sequence (year, last_number) VALUES (?, ?) ON CONFLICT(year) DO UPDATE SET last_number = excluded.last_number`).run(currentYear, highestSeq);
  }
}

export function migrateMultiProductSchema() {
  databaseConnection.exec('DROP TABLE IF EXISTS sales_new');
  const cols = getColumnNamesForTable('sales');
  addColumnIfMissing('sales', 'subtotal', 'REAL DEFAULT 0');
  addColumnIfMissing('sales', 'total_trolley_rent', 'REAL DEFAULT 0');

  const needsRecreate = cols.some(col => ['product_type', 'trolley_quantity', 'price_per_trolley'].includes(col) && isColumnNotNull('sales', col));
  if (!needsRecreate) return;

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

export function migrateNormalizedSalesSchema() {
  const cols = getColumnNamesForTable('sales');
  if (!cols.includes('product_type') && !cols.includes('trolley_quantity') && !cols.includes('price_per_trolley')) {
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

  const normCount = getRowCountForTable('sales_normalized');
  if (normCount === 0) {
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

  const finalCols = getColumnNamesForTable('sales');
  if (finalCols.includes('product_type')) databaseConnection.exec('ALTER TABLE sales DROP COLUMN product_type');
  if (finalCols.includes('trolley_quantity')) databaseConnection.exec('ALTER TABLE sales DROP COLUMN trolley_quantity');
  if (finalCols.includes('price_per_trolley')) databaseConnection.exec('ALTER TABLE sales DROP COLUMN price_per_trolley');
  if (finalCols.includes('invoice_date')) databaseConnection.exec('ALTER TABLE sales DROP COLUMN invoice_date');
}

function addColumnIfMissing(table, column, type) {
  if (!getColumnNamesForTable(table).includes(column)) {
    databaseConnection.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`);
  }
}