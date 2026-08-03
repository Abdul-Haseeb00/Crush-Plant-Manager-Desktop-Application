export const INVOICE_STATUS_UNPAID = 'UNPAID';
export const INVOICE_STATUS_PARTIALLY_PAID = 'PARTIALLY_PAID';
export const INVOICE_STATUS_PAID = 'PAID';

export const VALID_INVOICE_STATUSES = [
  INVOICE_STATUS_UNPAID,
  INVOICE_STATUS_PARTIALLY_PAID,
  INVOICE_STATUS_PAID,
];

export const VALID_PAYMENT_METHODS = ['cash', 'bank_transfer', 'cheque'];
export const VALID_EXPENSE_CATEGORIES = ['fuel', 'maintenance', 'labor', 'utility', 'rent', 'other'];
export const VALID_PRODUCT_CATEGORIES = ['aggregate', 'base', 'powder'];

export const DEFAULT_PRODUCTS = [
  { name: 'Crush 20mm', category: 'aggregate', pricePerTrolley: 3500, pricePerDumper: 1400 },
  { name: 'Crush 10mm', category: 'aggregate', pricePerTrolley: 3600, pricePerDumper: 1450 },
  { name: 'Khaka',      category: 'base',      pricePerTrolley: 2800, pricePerDumper: 1100 },
  { name: 'GSB',        category: 'base',      pricePerTrolley: 2600, pricePerDumper: 1000 },
  { name: 'Sub-base',   category: 'base',      pricePerTrolley: 2400, pricePerDumper:  950 },
  { name: 'Stone Dust', category: 'powder',    pricePerTrolley: 2000, pricePerDumper:  800 },
];