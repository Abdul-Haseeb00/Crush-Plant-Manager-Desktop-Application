// electron/database/seedDatabase.js
import databaseConnection from './databaseConnection.js';

// ═══════════════════════════════════════════════════════════════════
// HELPER FUNCTIONS
// ═══════════════════════════════════════════════════════════════════
const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const randomFloat = (min, max, decimals = 0) => {
  const val = Math.random() * (max - min) + min;
  const factor = Math.pow(10, decimals);
  return Math.round(val * factor) / factor;
};

const randomDateBetween = (start, end) => {
  const s = new Date(start).getTime();
  const e = new Date(end).getTime();
  return new Date(s + Math.random() * (e - s));
};

const formatDate = (d) => {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

const pickRandom = (arr) => arr[randomInt(0, arr.length - 1)];

const generatePhone = () => {
  const prefixes = ['0300', '0301', '0302', '0311', '0321', '0333', '0345'];
  return pickRandom(prefixes) + '-' + String(randomInt(1000000, 9999999));
};

const buildInvoiceNumber = (year, seq) => `INV-${year}-${String(seq).padStart(6, '0')}`;

// ═══════════════════════════════════════════════════════════════════
// DATA POOLS
// ═══════════════════════════════════════════════════════════════════
const customerNames = [
  'Ahmed Traders', 'Bismillah Construction', 'Al Noor Builders', 'Pak Engineering',
  'Khan Brothers', 'Rehman & Sons', 'Al Madina Developers', 'Usman Construction',
  'City Builders', 'Highway Contractors', 'Zam Zam Enterprises', 'Faisalabad Stone Co.',
  'Sindh Builders', 'Lahore Development', 'Karachi Infra', 'Quetta Materials',
  'Peshawar Construction', 'Rawalpindi Builders', 'Multan Mega Projects',
  'Hyderabad Developers', 'Gujranwala Construction', 'Sialkot Stone Works',
  'Bahawalpur Builders', 'Sargodha Contractors', 'Jhelum Infra', 'Sukkur Developers',
  'Larkana Builders', 'Mardan Construction', 'Mingora Enterprises', 'Kohat Materials',
  'Abbottabad Builders', 'Mansehra Contractors', 'Swat Stone Co.', 'Haripur Infra',
  'Nowshera Developers', 'Chitral Projects', 'Gilgit Builders', 'Skardu Construction',
  'Mirpur Materials', 'Muzaffarabad Builders', 'Attock Stone Works',
  'Jhang Contractors', 'Vehari Enterprises', 'Sahiwal Builders', 'Okara Construction'
];

const siteNames = [
  'Main Site', 'Phase 1', 'Phase 2', 'Extension', 'Warehouse', 'Plant Area',
  'North Block', 'South Block', 'East Site', 'West Yard', 'Central Hub',
  'Temporary Site', 'Project A', 'Project B', 'Workshop'
];

const addresses = [
  'Plot 12, Sector 7, Korangi Industrial Area, Karachi',
  'Near M2 Motorway, Lahore',
  'G.T. Road, Rawalpindi',
  'Industrial Estate, Multan',
  'Hyderabad Bypass, Hyderabad',
  'Sangjani, Islamabad',
  'Faisalabad Road, Peshawar',
  'Quetta Dry Port, Quetta',
  'Mardan Road, Swat',
  'Defence Housing Authority, Lahore',
  'Clifton, Karachi',
  'Johar Town, Lahore',
  'Cantt, Sialkot',
  'Model Town, Gujranwala',
  'Canal Road, Faisalabad'
];

const expenseDescriptions = {
  fuel: ['Diesel Purchase', 'Petrol for Generator', 'Fuel for Loader', 'Oil Tanker Refill'],
  maintenance: ['Crusher Belt Repair', 'Generator Servicing', 'Hydraulic Oil Change', 'Loader Maintenance', 'Conveyor Belt Replacement', 'Bearing Lubrication', 'Screen Mesh Repair'],
  labor: ['Daily Labour Wages', 'Weekly Labour Payment', 'Overtime Wages', 'Loader Operator Salary', 'Security Guard Payment'],
  utility: ['Office Electricity Bill', 'Water Supply Bill', 'Internet Bill', 'PTCL Landline'],
  rent: ['Monthly Plant Rent', 'Office Rent', 'Warehouse Rent'],
  other: ['PPE Purchase', 'First Aid Kit', 'Safety Sign Boards', 'Stationery Purchase', 'Tyre Replacement', 'Machine Grease', 'Hydraulic Oil Purchase']
};

// ═══════════════════════════════════════════════════════════════════
// DATABASE OPERATIONS
// ═══════════════════════════════════════════════════════════════════

/** Remove all demo data but keep table structures. */
function clearAllData() {
  databaseConnection.exec(`
    DELETE FROM payment_allocations;
    DELETE FROM payments;
    DELETE FROM sale_items;
    DELETE FROM sales;
    DELETE FROM expenses;
    DELETE FROM customers;
    DELETE FROM invoice_sequence;
  `);
  console.log('[SEED] Cleared existing demo data.');
}

/** Insert customers and return their IDs. */
function insertCustomers(names) {
  const insert = databaseConnection.prepare(`
    INSERT INTO customers (name, phone, site_name, address)
    VALUES (?, ?, ?, ?)
  `);

  const ids = [];
  const insertAll = databaseConnection.transaction(() => {
    for (const name of names) {
      const site = pickRandom(siteNames);
      const addr = pickRandom(addresses);
      const phone = generatePhone();
      const res = insert.run(name, phone, site, addr);
      ids.push(res.lastInsertRowid);
    }
  });
  insertAll();
  console.log(`[SEED] Inserted ${ids.length} customers.`);
  return ids;
}

/** Generate invoices for June 1‑30. Returns array of sale records with their items. */
function generateSales(customerIds, products) {
  const year = 2025;
  let nextSeq = 1;

  const insertSale = databaseConnection.prepare(`
    INSERT INTO sales (invoice_number, customer_id, sale_date, subtotal, total_trolley_rent, total_amount, trolley_rent, amount_paid_at_sale, invoice_status, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertItem = databaseConnection.prepare(`
    INSERT INTO sale_items (sale_id, product_id, quantity, price_per_product, trolley_rent_per_product, product_total, trolley_rent_total, line_total)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const salesData = [];

  const transaction = databaseConnection.transaction(() => {
    for (let day = 1; day <= 30; day++) {
      const date = formatDate(new Date(2025, 5, day)); // June
      // Random number of invoices per day (weekends fewer)
      const dayOfWeek = new Date(2025, 5, day).getDay(); // 0 = Sun
      const isWeekend = (dayOfWeek === 0 || dayOfWeek === 6);
      const minInvoices = isWeekend ? 1 : 2;
      const maxInvoices = isWeekend ? 3 : 8;
      const invoicesToday = randomInt(minInvoices, maxInvoices);

      for (let i = 0; i < invoicesToday; i++) {
        const customerId = pickRandom(customerIds);
        const itemCount = randomInt(1, 5);

        let subtotal = 0, totalTrolleyRent = 0;

        const items = [];
        // Choose random distinct products
        const shuffled = [...products].sort(() => Math.random() - 0.5);
        const chosen = shuffled.slice(0, itemCount);

        for (const prod of chosen) {
          const quantity = randomInt(1, 10);
          const price = prod.price_per_trolley * randomFloat(0.9, 1.1, 0); // slight variation
          const rentPerProduct = Math.random() < 0.4 ? randomInt(200, 2000) : 0; // 40% chance of trolley rent

          const productTotal = quantity * price;
          const trolleyRentTotal = quantity * rentPerProduct;
          const lineTotal = productTotal + trolleyRentTotal;

          subtotal += productTotal;
          totalTrolleyRent += trolleyRentTotal;

          items.push({
            product_id: prod.id,
            quantity,
            price_per_product: price,
            trolley_rent_per_product: rentPerProduct,
            product_total: productTotal,
            trolley_rent_total: trolleyRentTotal,
            line_total: lineTotal
          });
        }

        const totalAmount = subtotal + totalTrolleyRent;
        const paidAtSale = Math.random() < 0.5 ? randomFloat(0, totalAmount * 0.6, 0) : 0; // some initial payment

        const invoiceNumber = buildInvoiceNumber(year, nextSeq++);
        const status = paidAtSale >= totalAmount ? 'PAID' : paidAtSale > 0 ? 'PARTIALLY_PAID' : 'UNPAID';

        const saleResult = insertSale.run(
          invoiceNumber,
          customerId,
          date,
          subtotal,
          totalTrolleyRent,
          totalAmount,
          totalTrolleyRent, // trolley_rent column (legacy)
          paidAtSale,
          status,
          `Demo invoice ${invoiceNumber}`
        );

        const saleId = saleResult.lastInsertRowid;

        // Insert items
        for (const item of items) {
          insertItem.run(
            saleId,
            item.product_id,
            item.quantity,
            item.price_per_product,
            item.trolley_rent_per_product,
            item.product_total,
            item.trolley_rent_total,
            item.line_total
          );
        }

        salesData.push({
          id: saleId,
          customer_id: customerId,
          invoice_number: invoiceNumber,
          date,
          total_amount: totalAmount,
          paid_at_sale: paidAtSale,
          status
        });
      }
    }
  });

  transaction();
  console.log(`[SEED] Inserted ${salesData.length} sales.`);
  return salesData;
}

/** Generate payments to achieve the desired status distribution. */
function generatePayments(sales) {
  const insertPayment = databaseConnection.prepare(`
    INSERT INTO payments (customer_id, sale_id, amount, payment_method, payment_date, reference_number, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const insertAllocation = databaseConnection.prepare(`
    INSERT INTO payment_allocations (payment_id, sale_id, allocated_amount)
    VALUES (?, ?, ?)
  `);

  const paidSales = sales.filter(s => s.status === 'PAID');
  const partialSales = sales.filter(s => s.status === 'PARTIALLY_PAID');
  const unpaidSales = sales.filter(s => s.status === 'UNPAID');

  // Redistribute statuses according to the requirement (45% PAID, 35% PARTIAL, 20% UNPAID)
  const total = sales.length;
  const targetPaid = Math.round(total * 0.45);
  const targetPartial = Math.round(total * 0.35);

  // We'll reassign statuses by adjusting existing amounts. Simpler: we already generated some based on random paidAtSale, but we can override.
  // Instead of complex correction, we can ensure that sales are set to the target status by adjusting payments.
  // We'll just generate payments for each sale according to target status.

  // For simplicity, we'll treat the initially generated status as a base and add payments to achieve final target.
  // Actually we can directly create sales with desired status by manipulating paid_at_sale and later payments.
  // But we already inserted sales. We'll update the sales table after payment generation.
  // Let's generate payments that bring each sale to the desired final status.

  const finalStatus = []; // to record assigned status per sale

  // Helper: make a sale PAID by paying remaining balance
  const payFull = (sale, paymentDate) => {
    const remaining = sale.total_amount - sale.paid_at_sale;
    if (remaining <= 0) return;

    const method = pickRandom(['cash', 'bank_transfer', 'cheque']);
    const ref = generateReference(method, paymentDate);
    const payResult = insertPayment.run(sale.customer_id, sale.id, remaining, method, paymentDate, ref, 'Settlement');
    const payId = payResult.lastInsertRowid;
    insertAllocation.run(payId, sale.id, remaining);
    // Update sale
    databaseConnection.prepare('UPDATE sales SET invoice_status = \'PAID\', amount_paid_at_sale = ? WHERE id = ?')
      .run(sale.total_amount, sale.id);
  };

  const generateReference = (method, dateStr) => {
    const d = new Date(dateStr);
    const day = String(d.getDate()).padStart(2, '0');
    const mon = String(d.getMonth() + 1).padStart(2, '0');
    switch (method) {
      case 'bank_transfer': return `BANK-2025-${randomInt(1000, 9999)}`;
      case 'cheque': return `CHQ-${randomInt(100000, 999999)}`;
      default: return `TRX-${dateStr.replace(/-/g, '')}-${String(randomInt(1, 99)).padStart(2, '0')}`;
    }
  };

  const transaction = databaseConnection.transaction(() => {
    // Mark a random subset of currently unpaid/partial sales to become PAID
    const allSales = [...sales];
    const shuffled = allSales.sort(() => Math.random() - 0.5);
    let paidCount = 0, partialCount = 0;

    for (const sale of shuffled) {
      if (paidCount < targetPaid && sale.status !== 'PAID') {
        // Make this sale PAID
        const remaining = sale.total_amount - sale.paid_at_sale;
        if (remaining > 0) {
          const payDate = formatDate(randomDateBetween(sale.date, '2025-06-30'));
          const method = pickRandom(['cash', 'bank_transfer', 'cheque']);
          const ref = generateReference(method, payDate);
          const payResult = insertPayment.run(sale.customer_id, sale.id, remaining, method, payDate, ref, 'Full payment');
          const payId = payResult.lastInsertRowid;
          insertAllocation.run(payId, sale.id, remaining);
        }
        databaseConnection.prepare('UPDATE sales SET invoice_status = \'PAID\', amount_paid_at_sale = ? WHERE id = ?')
          .run(sale.total_amount, sale.id);
        sale.status = 'PAID';
        paidCount++;
      } else if (partialCount < targetPartial && sale.status !== 'PARTIALLY_PAID' && sale.status !== 'PAID') {
        // Make partial payment
        const remaining = sale.total_amount - sale.paid_at_sale;
        const paymentAmount = randomFloat(remaining * 0.3, remaining * 0.9, 0);
        const payDate = formatDate(randomDateBetween(sale.date, '2025-06-30'));
        const method = pickRandom(['cash', 'bank_transfer', 'cheque']);
        const ref = generateReference(method, payDate);
        const payResult = insertPayment.run(sale.customer_id, sale.id, paymentAmount, method, payDate, ref, 'Partial payment');
        const payId = payResult.lastInsertRowid;
        insertAllocation.run(payId, sale.id, paymentAmount);
        const newPaid = sale.paid_at_sale + paymentAmount;
        const newStatus = newPaid >= sale.total_amount ? 'PAID' : 'PARTIALLY_PAID';
        databaseConnection.prepare('UPDATE sales SET invoice_status = ?, amount_paid_at_sale = ? WHERE id = ?')
          .run(newStatus, newPaid, sale.id);
        sale.status = newStatus;
        partialCount++;
      }
    }

    // Remaining sales stay UNPAID or as they are (they already have initial status)
    // Ensure any leftover sales that were initially partial but not selected remain as they are.
  });

  transaction();
  console.log('[SEED] Payments generated.');
}

/** Insert random expenses. */
function generateExpenses() {
  const categories = ['fuel', 'maintenance', 'labor', 'utility', 'rent', 'other'];
  const insert = databaseConnection.prepare(`
    INSERT INTO expenses (description, category, expense_date, amount, payment_method, notes)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const count = randomInt(70, 100);
  const transaction = databaseConnection.transaction(() => {
    for (let i = 0; i < count; i++) {
      const category = pickRandom(categories);
      const desc = pickRandom(expenseDescriptions[category]);
      const date = formatDate(randomDateBetween('2025-06-01', '2025-06-30'));
      const amount = category === 'rent' ? randomInt(20000, 50000) :
                     category === 'labor' ? randomInt(5000, 15000) :
                     category === 'fuel' ? randomInt(8000, 25000) :
                     randomInt(1000, 8000);
      const method = pickRandom(['cash', 'bank_transfer', 'cheque']);
      const notes = Math.random() < 0.3 ? 'Urgent' : null;
      insert.run(desc, category, date, amount, method, notes);
    }
  });
  transaction();
  console.log(`[SEED] Inserted ${count} expenses.`);
}

/** Update invoice_sequence to match the highest generated invoice number. */
function syncInvoiceSequence() {
  const year = 2025;
  const maxSeq = databaseConnection.prepare(`
    SELECT MAX(CAST(SUBSTR(invoice_number, 14) AS INTEGER)) as maxSeq
    FROM sales WHERE invoice_number LIKE 'INV-${year}-%'
  `).get()?.maxSeq || 0;

  if (maxSeq > 0) {
    databaseConnection.prepare(`
      INSERT INTO invoice_sequence (year, last_number) VALUES (?, ?)
      ON CONFLICT(year) DO UPDATE SET last_number = excluded.last_number
    `).run(year, maxSeq);
    console.log(`[SEED] Invoice sequence updated: ${year} -> ${maxSeq}`);
  }
}

// ═══════════════════════════════════════════════════════════════════
// PUBLIC API
// ═══════════════════════════════════════════════════════════════════

/**
 * Clears existing data and populates the database with realistic
 * demo records for June 2025.
 */
export function seedDemoData() {
  console.log('[SEED] Starting demo data seeding...');
  try {
    // Ensure products exist (they should be seeded during schema init)
    const productCount = databaseConnection.prepare('SELECT COUNT(*) as count FROM products').get().count;
    if (productCount === 0) {
      throw new Error('No products in database. Run schema initialization first.');
    }

    clearAllData();

    const products = databaseConnection.prepare('SELECT * FROM products').all();
    const customerIds = insertCustomers(customerNames);

    const sales = generateSales(customerIds, products);
    generatePayments(sales);

    generateExpenses();
    syncInvoiceSequence();

    console.log('[SEED] Demo data seeding completed successfully.');
  } catch (error) {
    console.error('[SEED] Demo data seeding failed:', error.message);
    throw error;
  }
}