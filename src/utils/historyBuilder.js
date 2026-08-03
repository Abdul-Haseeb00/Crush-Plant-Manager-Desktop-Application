import { deriveInvoiceStatus, derivePaymentEffect, deriveLedgerEntryType } from './ledgerStatus.js';

// ═══════════════════════════════════════════════════════════════════
// historyBuilder.js — Production Customer Ledger Engine
// ═══════════════════════════════════════════════════════════════════
// Builds a professional accounting ledger exactly like SAP, Oracle
// Financials, or Tally.
//
// CORE PRINCIPLE: Invoice-Grouped Chronological Ledger
// ───────────────────────────────────────────────────────────────
// The ledger is organized as a sequence of INVOICE GROUPS, not a
// flat chronological stream. Each group contains:
//   1. The sale (invoice) row — frozen snapshot at creation time
//   2. Zero or more payment rows — frozen snapshots after each payment
//
// Invoice groups are ordered by the invoice's creation date.
// Within each group, the sale row comes first, followed by payment
// rows in the exact chronological order they were recorded.
//
// This matches how every major accounting package displays a
// customer ledger: you see INV-001 and everything that happened
// to it, then INV-002 and everything that happened to it, etc.
//
// HISTORICAL BALANCE GUARANTEE:
// ──────────────────────────────
// Every row's balance is a FROZEN SNAPSHOT of that invoice's
// state immediately after that specific transaction. The sale row
// shows balance = total - paidAtSale. The first payment row shows
// balance = previous balance - paymentAmount. These numbers never
// change once written — exactly like a handwritten ledger or SAP's
// line-item display.
//
// ACCOUNT RUNNING BALANCE:
// ────────────────────────
// After all invoice groups are assembled in order, a final pass
// computes the whole-account running balance (accountBalanceAfter),
// which is the customer's total outstanding immediately after each
// row. This is distinct from any single invoice's balance.
//
// PIPELINE (each stage is pure, testable, and single-responsibility):
//   STAGE 1  READING        — normalize raw backend rows
//   STAGE 2  ALLOCATION     — resolve which invoice(s) each payment touched
//   STAGE 3  REPLAY         — walk each invoice's timeline, snapshot per event
//   STAGE 4  MATERIALIZATION — turn each snapshot into the public row shape
//   STAGE 5  ASSEMBLY       — group by invoice, sort groups, flatten, compute running balance
// ═══════════════════════════════════════════════════════════════════

// ─────────────────────────────────────────────────────────────────
// STAGE 1 — READING
// ─────────────────────────────────────────────────────────────────
// Resolves the snake_case / camelCase ambiguity from different
// backend layers. Every function below this point works with a
// single, clean, normalized shape.

function readSaleId(sale)          { return sale.id ?? sale.saleId; }
function readSaleInvoiceNumber(sale) { return sale.invoice_number ?? sale.invoiceNumber ?? null; }
function readSaleDate(sale)        { return sale.sale_date ?? sale.saleDate ?? null; }
function readSaleCreatedAt(sale)   { return sale.created_at ?? sale.createdAt ?? readSaleDate(sale); }
function readSaleTotalAmount(sale) { return sale.totalAmount ?? sale.total_amount ?? sale.grandTotal ?? sale.grand_total ?? 0; }
function readSalePaidAtSale(sale)  { return sale.amount_paid_at_sale ?? sale.amountPaidAtSale ?? 0; }
function readSaleTrolleyRent(sale) { return sale.trolley_rent ?? sale.trolleyRent ?? 0; }
function readSaleProductType(sale) { return sale.product_type ?? sale.productType ?? null; }
function readSaleTrolleyQuantity(sale) { return sale.trolley_quantity ?? sale.trolleyQty ?? 0; }
function readSalePricePerTrolley(sale)   { return sale.price_per_trolley ?? sale.pricePerTrolley ?? 0; }
function readSaleNotes(sale)       { return sale.notes ?? null; }

function readPaymentId(payment)    { return payment.id ?? payment.paymentId; }
function readPaymentDate(payment)  { return payment.payment_date ?? payment.paymentDate ?? null; }
function readPaymentCreatedAt(payment) { return payment.created_at ?? payment.createdAt ?? readPaymentDate(payment); }
function readPaymentMethod(payment){ return payment.payment_method ?? payment.method ?? null; }
function readPaymentAmount(payment){ return payment.amount ?? 0; }
function readPaymentLegacySaleId(payment) { return payment.sale_id ?? payment.saleId ?? null; }

function readAllocationSaleId(allocation)   { return allocation.sale_id ?? allocation.saleId; }
function readAllocationAmount(allocation)   { return allocation.allocated_amount ?? allocation.allocatedAmount ?? allocation.amount ?? 0; }

function normalizeSale(rawSale) {
  return {
    saleId: readSaleId(rawSale),
    invoiceNumber: readSaleInvoiceNumber(rawSale),
    date: readSaleDate(rawSale),
    createdAt: readSaleCreatedAt(rawSale),
    totalAmount: readSaleTotalAmount(rawSale),
    paidAtSale: readSalePaidAtSale(rawSale),
    trolleyRent: readSaleTrolleyRent(rawSale),
    productType: readSaleProductType(rawSale),
    trolleyQuantity: readSaleTrolleyQuantity(rawSale),
    pricePerTrolley: readSalePricePerTrolley(rawSale),
    notes: readSaleNotes(rawSale),
  };
}

function normalizePayment(rawPayment) {
  return {
    paymentId: readPaymentId(rawPayment),
    date: readPaymentDate(rawPayment),
    createdAt: readPaymentCreatedAt(rawPayment),
    amount: readPaymentAmount(rawPayment),
    method: readPaymentMethod(rawPayment),
    legacySaleId: readPaymentLegacySaleId(rawPayment),
    rawAllocations: Array.isArray(rawPayment.allocations) ? rawPayment.allocations : [],
  };
}

// ─────────────────────────────────────────────────────────────────
// STAGE 2 — ALLOCATION RESOLUTION
// ─────────────────────────────────────────────────────────────────
// Determines WHICH invoice(s) a payment touched. This stage never
// computes a balance — it only resolves "payment X sent Y to sale Z",
// preserving the exact order the backend applied them.

function resolvePaymentAllocations(payment) {
  if (payment.rawAllocations.length > 0) {
    return payment.rawAllocations.map((allocation) => ({
      saleId: readAllocationSaleId(allocation),
      allocatedAmount: readAllocationAmount(allocation),
    }));
  }
  if (payment.legacySaleId != null) {
    return [{ saleId: payment.legacySaleId, allocatedAmount: payment.amount }];
  }
  return [];
}

// ─────────────────────────────────────────────────────────────────
// STAGE 3 — CHRONOLOGICAL REPLAY (the mathematical core)
// ─────────────────────────────────────────────────────────────────
// For a single invoice, builds its full timeline of events — exactly
// one "sale created" event, followed by zero or more "payment
// allocated" events — in true chronological order, and walks that
// timeline ONCE, snapshotting the invoice's state after each event.
//
// This is the ONE AND ONLY place in the entire codebase that
// computes an invoice balance. Every row the UI ever sees is a
// direct readout of one of these snapshots.

function buildSaleCreatedEvent(sale) {
  return {
    kind: 'SALE_CREATED',
    saleId: sale.saleId,
    createdAt: sale.createdAt,
    sourceDate: sale.date,
    amountPaidByThisEvent: sale.paidAtSale,
    sourceSale: sale,
    sourcePayment: null,
    allocatedAmount: null,
  };
}

function buildPaymentAllocatedEvent(payment, saleId, allocatedAmount) {
  return {
    kind: 'PAYMENT_ALLOCATED',
    saleId,
    createdAt: payment.createdAt,
    sourceDate: payment.date,
    amountPaidByThisEvent: allocatedAmount,
    sourceSale: null,
    sourcePayment: payment,
    allocatedAmount,
  };
}

function compareEventsChronologically(eventA, eventB) {
  const timeDelta = new Date(eventA.createdAt) - new Date(eventB.createdAt);
  if (timeDelta !== 0) return timeDelta;
  // SALE_CREATED always precedes a payment at the exact same instant
  if (eventA.kind !== eventB.kind) {
    return eventA.kind === 'SALE_CREATED' ? -1 : 1;
  }
  // Same-instant payments: stable tiebreak by payment id
  const idA = eventA.sourcePayment?.paymentId ?? 0;
  const idB = eventB.sourcePayment?.paymentId ?? 0;
  return idA - idB;
}

function replayInvoiceTimeline(sale, events) {
  const orderedEvents = [...events].sort(compareEventsChronologically);
  let paidSoFar = 0;
  const snapshots = [];

  for (const event of orderedEvents) {
    paidSoFar += event.amountPaidByThisEvent;
    const balance = Math.max(0, sale.totalAmount - paidSoFar);
    const status = deriveInvoiceStatus(paidSoFar, balance);

    snapshots.push({ event, paidSoFar, balance, status });
  }

  return snapshots;
}

function replayAllInvoices(sales, paymentEventsBySaleId) {
  const allSnapshots = [];
  for (const sale of sales) {
    const saleCreatedEvent = buildSaleCreatedEvent(sale);
    const paymentEvents = paymentEventsBySaleId.get(sale.saleId) || [];
    const events = [saleCreatedEvent, ...paymentEvents];
    const snapshots = replayInvoiceTimeline(sale, events);
    allSnapshots.push(...snapshots);
  }
  return allSnapshots;
}

function groupPaymentEventsBySaleId(payments) {
  const eventsBySaleId = new Map();
  for (const payment of payments) {
    const allocations = resolvePaymentAllocations(payment);
    for (const allocation of allocations) {
      if (allocation.saleId == null) continue;
      const event = buildPaymentAllocatedEvent(payment, allocation.saleId, allocation.allocatedAmount);
      if (!eventsBySaleId.has(allocation.saleId)) {
        eventsBySaleId.set(allocation.saleId, []);
      }
      eventsBySaleId.get(allocation.saleId).push(event);
    }
  }
  return eventsBySaleId;
}

function findUnallocatedPayments(payments) {
  return payments.filter((payment) => resolvePaymentAllocations(payment).length === 0);
}

// ─────────────────────────────────────────────────────────────────
// STAGE 4 — ROW MATERIALIZATION
// ─────────────────────────────────────────────────────────────────
// Turns a replay snapshot into the flat public row shape. Zero
// calculation — every number is read straight off the snapshot.

function describeSale(sale) {
  const parts = [];
  if (sale.productType) parts.push(sale.productType);
  if (sale.trolleyQuantity > 0) {
    parts.push(`${sale.trolleyQuantity} Trolley${sale.trolleyQuantity !== 1 ? 's' : ''}`);
  }
  if (sale.pricePerTrolley > 0) parts.push(`${sale.pricePerTrolley}/Trolley`);
  return parts.length > 0 ? parts.join(' • ') : null;
}

function materializeSaleRow(snapshot) {
  const sale = snapshot.event.sourceSale;
  return {
    id: `sale-${sale.saleId}`,
    date: sale.date,
    createdAt: sale.createdAt,
    invoiceNumber: sale.invoiceNumber,
    description: describeSale(sale),
    trolleyRent: sale.trolleyRent,
    invoiceAmount: sale.totalAmount,
    amountPaid: sale.paidAtSale,
    balance: snapshot.balance,
    method: null,
    status: snapshot.status,
    ledgerEntryType: deriveLedgerEntryType('sale'),
    // Internal: used for grouping and sorting, NOT rendered
    _saleId: sale.saleId,
    _groupKey: sale.invoiceNumber ?? `sale-${sale.saleId}`,
    _groupCreatedAt: sale.createdAt,
    _isSaleRow: true,
  };
}

function materializePaymentRow(snapshot, saleByIdLookup) {
  const event = snapshot.event;
  const payment = event.sourcePayment;
  const sale = saleByIdLookup.get(event.saleId);

  return {
    id: `pay-${payment.paymentId}-${event.saleId}`,
    date: payment.date,
    createdAt: payment.createdAt,
    invoiceNumber: sale?.invoiceNumber ?? null,
    description: 'Payment Received',
    trolleyRent: null,
    invoiceAmount: sale?.totalAmount ?? null,
    amountPaid: event.allocatedAmount,
    balance: snapshot.balance,
    method: payment.method,
    status: snapshot.status,
    ledgerEntryType: deriveLedgerEntryType('payment'),
    paymentEffect: derivePaymentEffect(snapshot.balance),
    // Internal: used for grouping and sorting, NOT rendered
    _saleId: event.saleId,
    _groupKey: sale?.invoiceNumber ?? `sale-${event.saleId}`,
    _groupCreatedAt: sale?.createdAt ?? payment.createdAt,
    _isSaleRow: false,
  };
}

function materializeUnallocatedPaymentRow(payment) {
  return {
    id: `pay-${payment.paymentId}-unallocated`,
    date: payment.date,
    createdAt: payment.createdAt,
    invoiceNumber: null,
    description: 'Payment Received',
    trolleyRent: null,
    invoiceAmount: null,
    amountPaid: payment.amount,
    balance: null,
    method: payment.method,
    status: null,
    ledgerEntryType: deriveLedgerEntryType('payment'),
    paymentEffect: null,
    // Internal: marks this as unallocated for sorting
    _saleId: null,
    _groupKey: `unallocated-${payment.paymentId}`,
    _groupCreatedAt: payment.createdAt,
    _isSaleRow: false,
    _isUnallocated: true,
  };
}

// ─────────────────────────────────────────────────────────────────
// STAGE 5 — ASSEMBLY (Invoice-Grouped Ledger)
// ─────────────────────────────────────────────────────────────────
// This is where the professional accounting ledger structure is
// built. The algorithm:
//
//   1. Group all rows by invoice (groupKey = invoiceNumber)
//   2. Sort invoice groups by the sale's createdAt (chronological)
//   3. Within each group: sale row first, then payments by createdAt
//   4. Append unallocated payments at the end, sorted by date
//   5. Flatten into final array
//   6. Compute whole-account running balance in one pass

/**
 * Groups rows by invoice. Each group contains the sale row and all
 * payment rows for that invoice. Returns a Map: groupKey -> rows[].
 */
function groupRowsByInvoice(rows) {
  const groups = new Map();
  for (const row of rows) {
    const key = row._groupKey;
    if (!groups.has(key)) {
      groups.set(key, []);
    }
    groups.get(key).push(row);
  }
  return groups;
}

/**
 * Sorts rows within an invoice group: sale row first, then payments
 * in chronological order.
 */
function sortInvoiceGroup(rows) {
  return rows.sort((a, b) => {
    // Sale row always comes first
    if (a._isSaleRow && !b._isSaleRow) return -1;
    if (!a._isSaleRow && b._isSaleRow) return 1;
    // Both are payments: sort by createdAt
    return new Date(a.createdAt) - new Date(b.createdAt);
  });
}

/**
 * Sorts invoice groups by the invoice's creation date.
 * Unallocated payments (no invoice) are sorted by their own date
 * and will appear after all invoice groups.
 */
function sortInvoiceGroups(groupEntries) {
  return groupEntries.sort(([, rowsA], [, rowsB]) => {
    const a = rowsA[0];
    const b = rowsB[0];
    // Unallocated payments go to the end
    if (a._isUnallocated && !b._isUnallocated) return 1;
    if (!a._isUnallocated && b._isUnallocated) return -1;
    // Both are invoices (or both unallocated): sort by group creation date
    return new Date(a._groupCreatedAt) - new Date(b._groupCreatedAt);
  });
}

/**
 * Computes how much a single row moves the WHOLE ACCOUNT's balance.
 * A sale increases what the customer owes by (invoiceAmount - amountPaid).
 * A payment decreases it by the payment's own amount.
 */
function computeAccountBalanceDelta(row) {
  return row.ledgerEntryType === deriveLedgerEntryType('sale')
    ? row.invoiceAmount - row.amountPaid
    : -row.amountPaid;
}

/**
 * Strips internal underscore-prefixed fields before returning to UI.
 */
function stripInternalFields(row) {
  const cleaned = { ...row };
  for (const key of Object.keys(cleaned)) {
    if (key.startsWith('_')) delete cleaned[key];
  }
  return cleaned;
}

/**
 * Walks the fully-ordered ledger once and stamps each row with the
 * running whole-account balance immediately after that row.
 */
function attachAccountRunningBalance(orderedRows) {
  let runningBalance = 0;
  return orderedRows.map((row) => {
    runningBalance += computeAccountBalanceDelta(row);
    return {
      ...row,
      accountBalanceAfter: Math.max(0, runningBalance),
    };
  });
}

// ═══════════════════════════════════════════════════════════════════
// PUBLIC ENTRY POINT
// ═══════════════════════════════════════════════════════════════════

/**
 * Builds the complete customer ledger from raw sales and payments.
 *
 * This is the ONLY function the UI should ever call. Every row in
 * the returned array is a complete, final, ready-to-render object.
 *
 * The returned ledger follows professional accounting software
 * conventions (SAP / Oracle / Tally):
 *   • Invoices appear in chronological order
 *   • Each invoice is followed immediately by its payment history
 *   • Every row's balance is a frozen historical snapshot
 *   • The accountBalanceAfter field gives the running whole-account balance
 *
 * @param {Array} sales    Raw sale rows from the backend
 * @param {Array} payments Raw payment rows, each optionally carrying
 *                          an `allocations` array
 * @returns {Array} Ledger rows grouped by invoice, each shaped as:
 *   { id, date, invoiceNumber, description, trolleyRent,
 *     invoiceAmount, amountPaid, balance, method, status,
 *     ledgerEntryType, accountBalanceAfter }
 */
export const buildUnifiedHistory = (sales = [], payments = []) => {
  // ── STAGE 1: Normalize raw backend shapes ──
  const normalizedSales = sales.map(normalizeSale);
  const normalizedPayments = payments.map(normalizePayment);

  const saleByIdLookup = new Map(normalizedSales.map((sale) => [sale.saleId, sale]));

  // ── STAGE 2: Resolve payment allocations ──
  const paymentEventsBySaleId = groupPaymentEventsBySaleId(normalizedPayments);
  const unallocatedPayments = findUnallocatedPayments(normalizedPayments);

  // ── STAGE 3: Replay every invoice's timeline (the only balance math) ──
  const snapshots = replayAllInvoices(normalizedSales, paymentEventsBySaleId);

  // ── STAGE 4: Materialize snapshots into public rows ──
  const invoiceRows = snapshots.map((snapshot) =>
    snapshot.event.kind === 'SALE_CREATED'
      ? materializeSaleRow(snapshot)
      : materializePaymentRow(snapshot, saleByIdLookup)
  );

  const unallocatedRows = unallocatedPayments.map(materializeUnallocatedPaymentRow);

  // ── STAGE 5: Assemble invoice-grouped ledger ──
  const allRows = [...invoiceRows, ...unallocatedRows];
  const grouped = groupRowsByInvoice(allRows);
  const sortedGroups = sortInvoiceGroups([...grouped.entries()]);

  // Flatten: for each group, sort internally, then concatenate
  let orderedRows = [];
  for (const [, groupRows] of sortedGroups) {
    const sortedGroup = sortInvoiceGroup(groupRows);
    orderedRows.push(...sortedGroup);
  }

  // ── STAGE 6: Compute running account balance ──
  const withRunningBalance = attachAccountRunningBalance(orderedRows);

  // ── STAGE 7: Strip internal fields, return clean rows ──
  return withRunningBalance.map(stripInternalFields);
};