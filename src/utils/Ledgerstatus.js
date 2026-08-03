// ═══════════════════════════════════════════════════════════════════
// ledgerStatus.js
// ═══════════════════════════════════════════════════════════════════
// Single source of truth for "what state is this invoice in" and
// "what did this payment do to the invoice(s) it touched".
//
// Both TransactionHistory.jsx (UI) and pdfExporter.js (PDF) import
// from here. Before this file existed, status was computed slightly
// differently in each place, which is how the UI and PDF could show
// two different answers for the same invoice. There is now exactly
// one place that knows the rule:
//
//   remaining > 0 and paid === 0   -> UNPAID
//   remaining > 0 and paid > 0     -> PARTIALLY_PAID
//   remaining === 0                -> FULLY_PAID
// ═══════════════════════════════════════════════════════════════════

export const INVOICE_STATUS = {
  UNPAID: 'UNPAID',
  PARTIALLY_PAID: 'PARTIALLY_PAID',
  FULLY_PAID: 'FULLY_PAID',
};

export const PAYMENT_EFFECT = {
  // This single payment, on its own, cleared the invoice's remaining balance.
  CLEARED_INVOICE: 'CLEARED_INVOICE',
  // The invoice still has a balance remaining after this payment.
  PARTIALLY_PAID_INVOICE: 'PARTIALLY_PAID_INVOICE',
};

/**
 * The one and only place that turns (paid, remaining) into a status.
 * Negative remaining (overpayment edge case) is treated as fully paid
 * rather than left ambiguous.
 */
export function deriveInvoiceStatus(paidAmount, remainingAmount) {
  const paid = paidAmount || 0;
  const remaining = remainingAmount || 0;

  if (remaining <= 0) return INVOICE_STATUS.FULLY_PAID;
  if (paid <= 0) return INVOICE_STATUS.UNPAID;
  return INVOICE_STATUS.PARTIALLY_PAID;
}

export const INVOICE_STATUS_LABEL = {
  [INVOICE_STATUS.UNPAID]: 'Unpaid',
  [INVOICE_STATUS.PARTIALLY_PAID]: 'Partially Paid',
  [INVOICE_STATUS.FULLY_PAID]: 'Fully Paid',
};

/**
 * What did this specific payment do to one invoice it was allocated to?
 * `invoiceRemainingAfter` is the invoice's remaining balance AFTER this
 * payment was applied (not before, and not "right now" if later payments
 * have since been made — this captures the effect at the time it happened).
 */
export function derivePaymentEffect(invoiceRemainingAfter) {
  return (invoiceRemainingAfter || 0) <= 0
    ? PAYMENT_EFFECT.CLEARED_INVOICE
    : PAYMENT_EFFECT.PARTIALLY_PAID_INVOICE;
}

export const PAYMENT_EFFECT_LABEL = {
  [PAYMENT_EFFECT.CLEARED_INVOICE]: 'Fully Cleared This Invoice',
  [PAYMENT_EFFECT.PARTIALLY_PAID_INVOICE]: 'Partial Payment On This Invoice',
};

// ═══════════════════════════════════════════════════════════════════
// Credit / Debit — standard ledger vocabulary
// ═══════════════════════════════════════════════════════════════════
// A sale DEBITS the customer's account (increases what they owe).
// A payment CREDITS the customer's account (reduces what they owe).
// This is the conventional meaning from the business's point of view:
// the customer is a debtor whose balance goes up on a debit, down on
// a credit — exactly mirroring a bank statement's Dr/Cr columns.

export const LEDGER_ENTRY_TYPE = {
  DEBIT: 'DEBIT',
  CREDIT: 'CREDIT',
};

export const LEDGER_ENTRY_TYPE_LABEL = {
  [LEDGER_ENTRY_TYPE.DEBIT]: 'Debit',
  [LEDGER_ENTRY_TYPE.CREDIT]: 'Credit',
};

export function deriveLedgerEntryType(historyEntryType) {
  return historyEntryType === 'sale' ? LEDGER_ENTRY_TYPE.DEBIT : LEDGER_ENTRY_TYPE.CREDIT;
}