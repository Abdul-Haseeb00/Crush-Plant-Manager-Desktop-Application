import * as customerRepository from '../repositories/customer.repository.js';
import * as saleRepository from '../repositories/sale.repository.js';
import * as paymentRepository from '../repositories/payment.repository.js';

export const createCustomer = (customerData) => {
  if (!customerData.name?.trim()) throw new Error('Customer name is required');
  if (!customerData.phone?.trim()) throw new Error('Customer phone is required');

  const existing = customerRepository.searchCustomers(customerData.phone);
  if (existing.length > 0) throw new Error(`Customer with phone ${customerData.phone} already exists`);

  return customerRepository.insertCustomer(customerData);
};

export const getAllCustomers = () => customerRepository.selectAllCustomers();
export const getCustomerById = (customerId) => {
  const customer = customerRepository.selectCustomerById(customerId);
  if (!customer) throw new Error(`Customer with identifier ${customerId} not found`);
  return customer;
};

export const updateCustomer = (customerId, customerData) => {
  const existing = customerRepository.selectCustomerById(customerId);
  if (!existing) throw new Error(`Customer with identifier ${customerId} not found`);
  if (!customerData.name?.trim()) throw new Error('Customer name is required');
  if (!customerData.phone?.trim()) throw new Error('Customer phone is required');
  return customerRepository.updateCustomer(customerId, customerData);
};

export const deleteCustomer = (customerId) => {
  const existing = customerRepository.selectCustomerById(customerId);
  if (!existing) throw new Error(`Customer with identifier ${customerId} not found`);

  const sales = saleRepository.selectSalesByCustomerId(customerId);
  if (sales.length > 0) throw new Error('Cannot delete customer with existing sales records');

  const payments = paymentRepository.selectPaymentsByCustomerId(customerId);
  if (payments.length > 0) throw new Error('Cannot delete customer with existing payment records');

  return customerRepository.deleteCustomer(customerId);
};

export const searchCustomers = (searchTerm) => {
  if (!searchTerm?.trim()) return customerRepository.selectAllCustomers();
  return customerRepository.searchCustomers(searchTerm);
};

// ═══════════════════════════════════════════════════════════════════
// BUILD UNIFIED LEDGER — sales + payments merged chronologically
// Each sale shows: total_amount (owed) and amount_paid_at_sale (paid)
// ═══════════════════════════════════════════════════════════════════
export const buildCustomerLedger = (customerId) => {
  const customer = customerRepository.selectCustomerById(customerId);
  if (!customer) throw new Error(`Customer with identifier ${customerId} not found`);

  const sales = saleRepository.selectSalesByCustomerId(customerId);
  const payments = paymentRepository.selectPaymentsByCustomerId(customerId);

  const saleEntries = sales.map((sale) => ({
    id: `SALE-${sale.id}`,
    date: sale.sale_date,
    type: 'sale',
    description: `${sale.product_type} — ${sale.trolley_quantity} trolleys @ Rs ${sale.price_per_trolley}`,
    debit: sale.total_amount || 0,
    credit: sale.amount_paid_at_sale || 0,
    reference: null,
    notes: sale.notes,
    raw: sale,
  }));

  const paymentEntries = payments.map((payment) => ({
    id: `PAY-${payment.id}`,
    date: payment.payment_date,
    type: 'payment',
    description: `Payment — ${payment.payment_method.replace('_', ' ')}`,
    debit: 0,
    credit: payment.amount || 0,
    reference: payment.reference_number,
    notes: payment.notes,
    raw: payment,
  }));

  // Merge and sort oldest first
  const allEntries = [...saleEntries, ...paymentEntries].sort(
    (a, b) => new Date(a.date) - new Date(b.date)
  );

  // Running balance
  let runningBalance = 0;
  const ledger = allEntries.map((entry) => {
    runningBalance += entry.debit;
    runningBalance -= entry.credit;
    return { ...entry, runningBalance: Math.max(0, runningBalance) };
  });

  const totalPurchases = saleEntries.reduce((s, e) => s + e.debit, 0);
  const totalPaidAtSale = saleEntries.reduce((s, e) => s + e.credit, 0);
  const totalAdditionalPayments = paymentEntries.reduce((s, e) => s + e.credit, 0);
  const totalPaid = totalPaidAtSale + totalAdditionalPayments;
  const outstandingBalance = totalPurchases - totalPaid;

  return {
    customer,
    ledger,
    summary: {
      totalPurchases,
      totalPaidAtSale,
      totalAdditionalPayments,
      totalPaid,
      outstandingBalance,
      progressPercentage: totalPurchases > 0 ? (totalPaid / totalPurchases) * 100 : 0,
    },
  };
};