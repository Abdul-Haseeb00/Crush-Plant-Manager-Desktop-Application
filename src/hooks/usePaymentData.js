// src/hooks/usePaymentData.js
import { useState, useEffect, useMemo, useCallback } from 'react';
import { formatPkr } from '../utils/formatters';
import { buildUnifiedHistory } from '../utils/historyBuilder';

export const usePaymentData = () => {
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [customers, setCustomers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [unifiedHistory, setUnifiedHistory] = useState([]);
  const [customerBalance, setCustomerBalance] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showError, setShowError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successDetails, setSuccessDetails] = useState([]);
  const [customerSales, setCustomerSales] = useState([]);
  const [payments, setPayments] = useState([]); // new: store all payments for date computation
  const [paymentForm, setPaymentForm] = useState({
    amount: '',
    payment_method: 'cash',
    payment_date: new Date().toISOString().split('T')[0],
    reference_number: '',
    notes: '',
    sale_id: '',
  });
  const [errors, setErrors] = useState({});

  // Load customers with enriched balance info
  useEffect(() => {
    loadCustomers();
  }, []);

  const loadCustomers = async () => {
    try {
      setIsLoading(true);
      if (!window.api?.customer?.getAll) {
        throw new Error('Customer API not available. Check preload.js');
      }
      const customerList = await window.api.customer.getAll();

      const enrichedCustomers = await Promise.all(
        customerList.map(async (customer) => {
          try {
            const balance = await window.api.payment.getCustomerBalance(customer.id);
            const pmts = await window.api.payment.getByCustomer(customer.id);

            const lastPaymentDate =
              pmts.length > 0
                ? new Date(pmts[pmts.length - 1].payment_date).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })
                : 'No payments yet';

            const outstanding = balance?.outstandingBalance ?? balance?.balanceDue ?? 0;
            const status = outstanding > 40000 ? 'warning' : 'active';

            return {
              id: customer.id,
              name: customer.name,
              phone: customer.phone,
              totalPurchases: balance?.totalSalesAmount ?? balance?.totalSales ?? 0,
              totalPaid: balance?.totalPaid ?? 0,
              balance: outstanding,
              lastPayment: lastPaymentDate,
              status,
            };
          } catch (err) {
            console.error(`Balance error for customer ${customer.id}:`, err);
            return {
              id: customer.id,
              name: customer.name,
              phone: customer.phone,
              totalPurchases: 0,
              totalPaid: 0,
              balance: 0,
              lastPayment: 'No payments yet',
              status: 'active',
            };
          }
        })
      );
      setCustomers(enrichedCustomers);
    } catch (err) {
      console.error('Error loading customers:', err);
      setErrorMessage(err.message);
      setShowError(true);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle customer selection – load sales, payments, balance
  const handleCustomerSelect = async (customer) => {
    setSelectedCustomer(customer);
    setShowForm(true);
    setErrors({});
    setErrorMessage('');

    try {
      const [sales, pmts, balance] = await Promise.all([
        window.api.sale.getByCustomer(customer.id),
        window.api.payment.getByCustomer(customer.id),
        window.api.payment.getCustomerBalance(customer.id),
      ]);

      // Only unpaid sales for allocation
      const unpaidSales = (sales || []).filter((sale) => {
        const totalPaid = sale.total_paid ?? sale.amount_paid_at_sale ?? 0;
        const balanceDue = sale.balance_due ?? (sale.total_amount - totalPaid);
        return balanceDue > 0;
      });
      setCustomerSales(unpaidSales);
      setPayments(pmts || []);

      const historyWithBalance = buildUnifiedHistory(sales || [], pmts || []);
      setUnifiedHistory(historyWithBalance);

      setCustomerBalance({
        totalSalesAmount: balance?.totalSalesAmount ?? balance?.totalSales ?? 0,
        totalPaid: balance?.totalPaid ?? 0,
        outstandingBalance: balance?.outstandingBalance ?? balance?.balanceDue ?? 0,
      });
    } catch (err) {
      console.error('Error loading customer data:', err);
      setUnifiedHistory([]);
      setCustomerBalance(null);
      setCustomerSales([]);
      setErrorMessage(err.message || 'Failed to load customer data.');
      setShowError(true);
    }
  };

  const handleBack = () => {
    setSelectedCustomer(null);
    setShowForm(false);
    setUnifiedHistory([]);
    setCustomerBalance(null);
    setCustomerSales([]);
    setPayments([]);
    setPaymentForm({
      amount: '',
      payment_method: 'cash',
      payment_date: new Date().toISOString().split('T')[0],
      reference_number: '',
      notes: '',
      sale_id: '',
    });
    setErrors({});
  };

  const handleChange = (field, value) => {
    setPaymentForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  // Compute minimum allowed date for the payment date picker
  const minimumAllowedDate = useMemo(() => {
    if (!selectedCustomer) return undefined;
    const saleId = paymentForm.sale_id;

    if (saleId) {
      const selectedSale = customerSales.find(s => s.id === parseInt(saleId));
      if (!selectedSale) return undefined;
      const saleBusinessDate = selectedSale.sale_date; // already business_date
      const salePayments = payments.filter(p => {
        if (p.sale_id === parseInt(saleId)) return true;
        if (p.allocations && p.allocations.some(a => a.sale_id === parseInt(saleId))) return true;
        return false;
      });
      const latestPaymentDate = salePayments.reduce((latest, p) => {
        const pd = p.payment_date;
        if (!latest || pd > latest) return pd;
        return latest;
      }, null);

      if (latestPaymentDate && latestPaymentDate > saleBusinessDate) {
        return latestPaymentDate;
      }
      return saleBusinessDate;
    }

    // Auto-allocation: earliest unpaid sale business date
    if (customerSales.length > 0) {
      const earliestDate = customerSales.reduce((min, s) => {
        if (!min || s.sale_date < min) return s.sale_date;
        return min;
      }, null);
      return earliestDate || undefined;
    }
    return undefined;
  }, [selectedCustomer, paymentForm.sale_id, customerSales, payments]);

  // Validation – frontend checks for amount, date, reference, etc.
  const validate = () => {
    const newErrors = {};
    const amount = parseFloat(paymentForm.amount);

    if (!amount || amount <= 0) {
      newErrors.amount = 'Valid amount required';
    } else if (customerBalance && amount > customerBalance.outstandingBalance) {
      newErrors.amount = `Payment amount cannot exceed the outstanding balance. Outstanding Balance: ${formatPkr(customerBalance.outstandingBalance)}`;
    }

    // Check against specific invoice balance if selected
    if (paymentForm.sale_id && amount > 0) {
      const selectedSale = customerSales.find((s) => s.id === parseInt(paymentForm.sale_id));
      if (selectedSale) {
        const saleBalance =
          selectedSale.balance_due ??
          (selectedSale.total_amount - (selectedSale.total_paid ?? selectedSale.amount_paid_at_sale ?? 0));
        if (amount > saleBalance) {
          newErrors.amount = `Payment amount exceeds invoice balance. Invoice Balance: ${formatPkr(saleBalance)}`;
        }
      }
    }

    // Payment date validation against minimumAllowedDate
    if (minimumAllowedDate && paymentForm.payment_date < minimumAllowedDate) {
      newErrors.payment_date = `Date cannot be earlier than ${new Date(minimumAllowedDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
    }

    if (paymentForm.payment_method !== 'cash' && !paymentForm.reference_number.trim()) {
      newErrors.reference_number = `Reference number required for ${paymentForm.payment_method.replace('_', ' ')}`;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate() || !selectedCustomer) return;

    setIsSubmitting(true);
    try {
      const paymentData = {
        customer_id: selectedCustomer.id,
        sale_id: paymentForm.sale_id ? parseInt(paymentForm.sale_id) : null,
        amount: parseFloat(paymentForm.amount),
        payment_method: paymentForm.payment_method,
        payment_date: paymentForm.payment_date,
        reference_number: paymentForm.reference_number || null,
        notes: paymentForm.notes || null,
      };

      await window.api.payment.create(paymentData);

      // Reload data after successful payment
      const [sales, pmts, balance] = await Promise.all([
        window.api.sale.getByCustomer(selectedCustomer.id),
        window.api.payment.getByCustomer(selectedCustomer.id),
        window.api.payment.getCustomerBalance(selectedCustomer.id),
      ]);

      const unpaidSales = (sales || []).filter((sale) => {
        const totalPaid = sale.total_paid ?? sale.amount_paid_at_sale ?? 0;
        const balanceDue = sale.balance_due ?? (sale.total_amount - totalPaid);
        return balanceDue > 0;
      });
      setCustomerSales(unpaidSales);
      setPayments(pmts || []);

      const historyWithBalance = buildUnifiedHistory(sales || [], pmts || []);
      setUnifiedHistory(historyWithBalance);

      setCustomerBalance({
        totalSalesAmount: balance?.totalSalesAmount ?? balance?.totalSales ?? 0,
        totalPaid: balance?.totalPaid ?? 0,
        outstandingBalance: balance?.outstandingBalance ?? balance?.balanceDue ?? 0,
      });

      // Update selected customer's balance for the summary card
      setSelectedCustomer((prev) => ({
        ...prev,
        totalPaid: balance?.totalPaid ?? prev.totalPaid,
        balance: balance?.outstandingBalance ?? balance?.balanceDue ?? prev.balance,
        lastPayment: new Date().toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        }),
      }));

      // Refresh the customer list to update balance status
      await loadCustomers();

      setSuccessDetails([
        { label: 'Customer', value: selectedCustomer.name },
        { label: 'Amount', value: formatPkr(parseFloat(paymentForm.amount)) },
        {
          label: 'Method',
          value: paymentData.payment_method
            .replace('_', ' ')
            .replace(/\b\w/g, (l) => l.toUpperCase()),
        },
        {
          label: 'New Balance',
          value: formatPkr(Math.max(0, balance?.outstandingBalance ?? balance?.balanceDue ?? 0)),
        },
      ]);
      setShowSuccess(true);

      // Reset form
      setPaymentForm({
        amount: '',
        payment_method: 'cash',
        payment_date: new Date().toISOString().split('T')[0],
        reference_number: '',
        notes: '',
        sale_id: '',
      });
    } catch (err) {
      console.error('Payment error:', err);
      const message = err.message || 'Failed to record payment';
      setErrorMessage(message);
      setShowError(true);
      setErrors((prev) => ({ ...prev, general: message }));
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredCustomers = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.phone.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const currentBalance = customerBalance?.outstandingBalance ?? selectedCustomer?.balance ?? 0;
  const newBalance = currentBalance - (parseFloat(paymentForm.amount) || 0);

  return {
    selectedCustomer,
    showForm,
    customers,
    isLoading,
    searchQuery,
    unifiedHistory,
    customerBalance,
    isSubmitting,
    showSuccess,
    showError,
    errorMessage,
    successDetails,
    customerSales,        // only unpaid sales
    paymentForm,
    errors,
    filteredCustomers,
    currentBalance,
    newBalance,
    minimumAllowedDate,   // new
    setSearchQuery,
    handleCustomerSelect,
    handleBack,
    handleChange,
    handleSubmit,
    setShowSuccess,
    setShowError,         // new
  };
};