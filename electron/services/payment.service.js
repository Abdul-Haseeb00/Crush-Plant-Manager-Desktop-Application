// electron/services/payment.service.js
import * as paymentRepository from '../repositories/payment.repository.js';
import * as saleService from './sale.service.js';
import * as saleRepository from '../repositories/sale.repository.js';

export const createPayment = (paymentData) => {
  if (!paymentData.customer_id) throw new Error('Customer is required');
  if (!paymentData.amount || paymentData.amount <= 0) throw new Error('Amount must be greater than zero');
  if (!paymentData.payment_method) throw new Error('Payment method is required');
  if (!paymentData.payment_date) throw new Error('Payment date is required');

  // Validate against total customer outstanding
  const customerBalance = paymentRepository.getCustomerBalance(paymentData.customer_id);
  if (paymentData.amount > customerBalance.balanceDue) {
    throw new Error(`Payment amount exceeds outstanding balance. Outstanding Balance: PKR ${customerBalance.balanceDue.toLocaleString('en-IN')}`);
  }

  // Compute minimum allowed business date
  let minBusinessDate = null;
  let allocations = [];
  let primarySaleId = paymentData.sale_id || null;

  if (paymentData.sale_id) {
    // Specific invoice selected
    const sale = saleRepository.selectSaleById(paymentData.sale_id);
    if (!sale) throw new Error('Selected invoice not found');

    const saleBalance = sale.balance_due ?? (sale.total_amount - (sale.total_paid ?? sale.amount_paid_at_sale ?? 0));
    if (paymentData.amount > saleBalance) {
      throw new Error(`Payment amount exceeds invoice balance. Invoice Balance: PKR ${saleBalance.toLocaleString('en-IN')}`);
    }

    // Minimum date = max(sale business date, latest payment date for that sale)
    const saleBusinessDate = paymentRepository.getSaleBusinessDate(paymentData.sale_id);
    const latestPaymentDate = paymentRepository.getLatestPaymentDateForSale(paymentData.sale_id);
    minBusinessDate = saleBusinessDate;
    if (latestPaymentDate && latestPaymentDate > minBusinessDate) {
      minBusinessDate = latestPaymentDate;
    }

    allocations = [{
      sale_id: parseInt(paymentData.sale_id),
      allocated_amount: parseFloat(paymentData.amount)
    }];
    primarySaleId = parseInt(paymentData.sale_id);
  } else {
    // Auto-allocate FIFO – use earliest unpaid sale business date as minimum
    const earliestUnpaidDate = paymentRepository.getEarliestUnpaidSaleBusinessDate(paymentData.customer_id);
    minBusinessDate = earliestUnpaidDate || new Date().toISOString().split('T')[0]; // fallback to today

    const unpaidSales = saleRepository.selectUnpaidSalesByCustomerId(paymentData.customer_id);
    let remaining = parseFloat(paymentData.amount);

    for (const sale of unpaidSales) {
      if (remaining <= 0) break;
      const saleBalance = sale.balance_due ?? (sale.total_amount - (sale.total_paid ?? sale.amount_paid_at_sale ?? 0));
      const allocAmount = Math.min(remaining, saleBalance);
      allocations.push({ sale_id: sale.id, allocated_amount: allocAmount });
      remaining -= allocAmount;
      if (!primarySaleId) primarySaleId = sale.id;
    }
  }

  // Validate payment date >= minBusinessDate
  if (minBusinessDate && paymentData.payment_date < minBusinessDate) {
    throw new Error(
      `Payment date cannot be before ${minBusinessDate}. Minimum allowed date: ${minBusinessDate}`
    );
  }

  // Set business_date to payment_date
  const paymentDataWithSaleId = {
    ...paymentData,
    sale_id: primarySaleId,
    business_date: paymentData.payment_date,
  };

  const result = paymentRepository.insertPaymentWithAllocations(paymentDataWithSaleId, allocations);

  const affectedSaleIds = [...new Set(allocations.map(a => a.sale_id))];
  for (const saleId of affectedSaleIds) {
    saleService.recalculateSaleStatus(saleId);
  }

  return result;
};

export const getAllPayments = () => paymentRepository.selectAllPayments();
export const getPaymentById = (id) => paymentRepository.selectPaymentById(id);
export const getPaymentsByCustomer = (customerId) => paymentRepository.selectPaymentsByCustomerId(customerId);
export const getPaymentsBySale = (saleId) => paymentRepository.selectPaymentsBySaleId(saleId);

export const deletePayment = (paymentId) => {
  const payment = paymentRepository.selectPaymentById(paymentId);
  if (!payment) throw new Error(`Payment ${paymentId} not found`);

  const allocations = paymentRepository.getAllocationsByPaymentId(paymentId);
  const affectedSaleIds = allocations.map(a => a.sale_id);

  if (payment.sale_id && !affectedSaleIds.includes(payment.sale_id)) {
    affectedSaleIds.push(payment.sale_id);
  }

  const result = paymentRepository.deletePayment(paymentId);

  for (const saleId of affectedSaleIds) {
    saleService.recalculateSaleStatus(saleId);
  }

  return result;
};

export const getCustomerBalance = (customerId) => {
  if (!customerId) throw new Error('Customer ID is required');
  const balance = paymentRepository.getCustomerBalance(customerId);
  return {
    customerId: balance.customerId,
    totalSalesAmount: balance.totalSales,
    totalPaid: balance.totalPaid,
    outstandingBalance: balance.balanceDue,
    totalSales: balance.totalSales,
    totalPayments: balance.totalPayments,
    paidAtSale: balance.paidAtSale,
    totalPaidRaw: balance.totalPaid,
    balanceDue: balance.balanceDue,
  };
};