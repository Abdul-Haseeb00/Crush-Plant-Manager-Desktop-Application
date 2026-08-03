// electron/services/sale.service.js
import * as saleRepository from '../repositories/sale.repository.js';
import { generateNextInvoiceNumber } from '../utils/invoiceNumber.js';

const determineInitialInvoiceStatus = (amountPaidAtSale, totalAmount) => {
  const paid = amountPaidAtSale || 0;
  if (paid === 0) return 'UNPAID';
  if (paid < totalAmount) return 'PARTIALLY_PAID';
  return 'PAID';
};

export const createSaleWithItems = (saleData) => {
  if (!saleData.customer_id) throw new Error('Customer is required');
  if (!saleData.sale_date) throw new Error('Sale date is required');
  if (!saleData.items || !Array.isArray(saleData.items) || saleData.items.length === 0) {
    throw new Error('At least one product item is required');
  }

  let subtotal = 0;
  let totalTrolleyRent = 0;

  const itemsToInsert = saleData.items.map((item) => {
    if (!item.product_id) throw new Error('Product ID required');
    if (!item.quantity || item.quantity <= 0) throw new Error('Quantity must be > 0');
    if (!item.price_per_product || item.price_per_product <= 0) throw new Error('Price per product required');

    const quantity = parseFloat(item.quantity);
    const price = parseFloat(item.price_per_product);
    const rentPerProduct = parseFloat(item.trolley_rent_per_product) || 0;

    const productTotal = quantity * price;
    const trolleyRentTotal = quantity * rentPerProduct;
    const lineTotal = productTotal + trolleyRentTotal;

    subtotal += productTotal;
    totalTrolleyRent += trolleyRentTotal;

    return {
      product_id: parseInt(item.product_id),
      quantity,
      price_per_product: price,
      trolley_rent_per_product: rentPerProduct,
      product_total: productTotal,
      trolley_rent_total: trolleyRentTotal,
      line_total: lineTotal,
    };
  });

  const grandTotal = subtotal + totalTrolleyRent;
  const amountPaidAtSale = parseFloat(saleData.amount_paid_at_sale) || 0;

  if (amountPaidAtSale > grandTotal) {
    throw new Error('Amount paid cannot exceed grand total');
  }

  const invoiceNumber = generateNextInvoiceNumber();
  const invoiceStatus = determineInitialInvoiceStatus(amountPaidAtSale, grandTotal);

  const saleToInsert = {
    invoice_number: invoiceNumber,
    customer_id: saleData.customer_id,
    sale_date: saleData.sale_date,
    business_date: saleData.sale_date,   // ← user-selected business date
    subtotal,
    total_trolley_rent: totalTrolleyRent,
    total_amount: grandTotal,
    trolley_rent: totalTrolleyRent,
    amount_paid_at_sale: amountPaidAtSale,
    invoice_status: invoiceStatus,
    notes: saleData.notes || null,
  };

  const saleId = saleRepository.insertSaleWithItems(saleToInsert, itemsToInsert);

  return {
    id: saleId,
    saleId,
    invoice_number: invoiceNumber,
    total_amount: grandTotal,
    amount_paid_at_sale: amountPaidAtSale,
    balance_due: grandTotal - amountPaidAtSale,
    invoice_status: invoiceStatus,
    customer_id: saleData.customer_id,
    sale_date: saleData.sale_date,
    notes: saleData.notes,
  };
};

export const getAllSales = () => saleRepository.selectAllSales();
export const getSalesByCustomerId = (customerId) => saleRepository.selectSalesByCustomerId(customerId);
export const getSaleById = (saleId) => {
  const sale = saleRepository.selectSaleById(saleId);
  if (!sale) throw new Error(`Sale with identifier ${saleId} not found`);
  return sale;
};
export const getSaleByInvoiceNumber = (invoiceNumber) => {
  if (!invoiceNumber) throw new Error('Invoice number is required');
  const sale = saleRepository.selectSaleByInvoiceNumber(invoiceNumber);
  if (!sale) throw new Error(`Invoice ${invoiceNumber} not found`);
  return sale;
};

export const updateSale = (saleId, saleData) => {
  const existing = saleRepository.selectSaleById(saleId);
  if (!existing) throw new Error(`Sale with identifier ${saleId} not found`);
  if (saleData.amount_paid_at_sale > saleData.total_amount) {
    throw new Error('Amount paid at sale cannot exceed total amount');
  }
  const totalPaidAtSale = saleData.amount_paid_at_sale || 0;
  const existingAllocations = (existing.total_paid || 0) - (existing.amount_paid_at_sale || 0);
  const totalPaid = totalPaidAtSale + existingAllocations;
  const totalAmount = saleData.total_amount || existing.total_amount;

  let updatedStatus;
  if (totalPaid >= totalAmount) updatedStatus = 'PAID';
  else if (totalPaid > 0) updatedStatus = 'PARTIALLY_PAID';
  else updatedStatus = 'UNPAID';

  return saleRepository.updateSale(saleId, { ...saleData, invoice_status: updatedStatus });
};

export const deleteSale = (saleId) => {
  const existing = saleRepository.selectSaleById(saleId);
  if (!existing) throw new Error(`Sale with identifier ${saleId} not found`);
  return saleRepository.deleteSale(saleId);
};

export const searchSales = (searchTerm) => {
  if (!searchTerm || !searchTerm.trim()) return saleRepository.selectAllSales();
  return saleRepository.searchSales(searchTerm);
};

export const updateSaleInvoiceStatus = (saleId, invoiceStatus) => {
  const existing = saleRepository.selectSaleById(saleId);
  if (!existing) throw new Error(`Sale with identifier ${saleId} not found`);
  const normalized = invoiceStatus?.toUpperCase().replace('-', '_');
  if (!['UNPAID', 'PARTIALLY_PAID', 'PAID'].includes(normalized)) {
    throw new Error(`Invalid invoice status: ${invoiceStatus}`);
  }
  return saleRepository.updateSaleInvoiceStatus(saleId, normalized);
};

export const recalculateSaleStatus = (saleId) => {
  const summary = saleRepository.getSalePaymentSummary(saleId);
  if (!summary) throw new Error(`Sale ${saleId} not found`);
  const totalPaid = (summary.amount_paid_at_sale || 0) + (summary.payments_total || 0);
  const totalAmount = summary.total_amount || 0;
  let newStatus;
  if (totalPaid >= totalAmount) newStatus = 'PAID';
  else if (totalPaid > 0) newStatus = 'PARTIALLY_PAID';
  else newStatus = 'UNPAID';
  if (summary.invoice_status !== newStatus) {
    saleRepository.updateSaleInvoiceStatus(saleId, newStatus);
  }
  return newStatus;
};

export const getUnpaidSalesByCustomer = (customerId) => {
  return saleRepository.selectUnpaidSalesByCustomerId(customerId);
};