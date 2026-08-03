// src/pages/AddSale.jsx
import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Receipt,
  User,
  Package,
  Banknote,
  Calendar,
  FileText,
  AlertCircle,
  Save,
  Calculator,
  Loader2,
  Printer,
  Eye,
  X,
  Plus,
  Trash2,
  Info,
} from 'lucide-react';

const AddSale = () => {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // ── Invoice‑level state ──
  const [invoiceData, setInvoiceData] = useState({
    customer_id: '',
    sale_date: new Date().toISOString().split('T')[0],
    amount_paid_at_sale: '',
    notes: '',
  });

  // ── Invoice items (always at least 1 row) ──
  const [invoiceItems, setInvoiceItems] = useState([
    {
      product_id: '',
      product_name: '',
      product_type: 'trolley',        // new field – "trolley" or "dumper"
      quantity: '',
      price_per_product: '',          // auto‑filled from product
      trolley_rent_per_product: '',   // user input
    },
  ]);

  const [errors, setErrors] = useState({});
  const [itemErrors, setItemErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);

  // ── Success dialog state ──
  const [showInvoiceSuccess, setShowInvoiceSuccess] = useState(false);
  const [createdSale, setCreatedSale] = useState(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        setIsLoading(true);
        const [customerList, productList] = await Promise.all([
          window.api.customer.getAll(),
          window.api.product.getAll(),
        ]);
        setCustomers(customerList);
        setProducts(productList);
      } catch (error) {
        console.error('Failed to load data:', error);
      } finally {
        setIsLoading(false);
      }
    };
    loadData();
  }, []);

  // ── Live calculations ──
  const calculateItemTotals = useCallback((item) => {
    const qty = parseFloat(item.quantity) || 0;
    const price = parseFloat(item.price_per_product) || 0;
    const rentPerProduct = parseFloat(item.trolley_rent_per_product) || 0;

    const productTotal = qty * price;
    const trolleyRentTotal = qty * rentPerProduct;
    const lineTotal = productTotal + trolleyRentTotal;

    return { productTotal, trolleyRentTotal, lineTotal };
  }, []);

  const invoiceTotals = useCallback(() => {
    let subtotal = 0;
    let totalTrolleyRent = 0;
    invoiceItems.forEach((item) => {
      const { productTotal, trolleyRentTotal } = calculateItemTotals(item);
      subtotal += productTotal;
      totalTrolleyRent += trolleyRentTotal;
    });
    const grandTotal = subtotal + totalTrolleyRent;
    const amountPaid = parseFloat(invoiceData.amount_paid_at_sale) || 0;
    const remainingBalance = Math.max(0, grandTotal - amountPaid);
    return { subtotal, totalTrolleyRent, grandTotal, amountPaid, remainingBalance };
  }, [invoiceItems, invoiceData.amount_paid_at_sale, calculateItemTotals]);

  const { subtotal, totalTrolleyRent, grandTotal, amountPaid, remainingBalance } = invoiceTotals();

  // ── Invoice‑level field change ──
  const handleInvoiceChange = (field, value) => {
    setInvoiceData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  // ── Item field change – auto‑price on product or type change ──
  const handleItemChange = (index, field, value) => {
    setInvoiceItems((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };

      // When product ID or product type changes, auto‑fill the correct price
      if (field === 'product_id' || field === 'product_type') {
        const item = updated[index];
        const selectedProduct = products.find((p) => p.id === parseInt(item.product_id));
        if (selectedProduct) {
          item.product_name = selectedProduct.name;
          // Pick price based on product_type
          item.price_per_product =
            item.product_type === 'dumper'
              ? selectedProduct.price_per_dumper?.toString()
              : selectedProduct.price_per_trolley?.toString();
        }
      }

      return updated;
    });

    // Clear row‑level errors on change
    if (itemErrors[index]) {
      setItemErrors((prev) => {
        const updated = { ...prev };
        delete updated[index];
        return updated;
      });
    }
  };

  // ── Add / Remove items ──
  const handleAddItem = () => {
    setInvoiceItems((prev) => [
      ...prev,
      {
        product_id: '',
        product_name: '',
        product_type: 'trolley',
        quantity: '',
        price_per_product: '',
        trolley_rent_per_product: '',
      },
    ]);
  };

  const handleRemoveItem = (index) => {
    if (invoiceItems.length <= 1) return;
    setInvoiceItems((prev) => prev.filter((_, i) => i !== index));
    setItemErrors((prev) => {
      const updated = { ...prev };
      delete updated[index];
      const reindexed = {};
      Object.entries(updated).forEach(([key, val]) => {
        const keyNum = parseInt(key);
        if (keyNum > index) {
          reindexed[keyNum - 1] = val;
        } else {
          reindexed[keyNum] = val;
        }
      });
      return reindexed;
    });
  };

  // ── Validation ──
  const validate = () => {
    const validationErrors = {};
    const itemValidationErrors = {};

    if (!invoiceData.customer_id) validationErrors.customer_id = 'Customer is required';

    invoiceItems.forEach((item, idx) => {
      const row = {};
      if (!item.product_id) row.product_id = 'Product required';
      if (!item.quantity || parseFloat(item.quantity) <= 0) row.quantity = 'Valid quantity required';
      if (!item.price_per_product || parseFloat(item.price_per_product) <= 0) row.price_per_product = 'Price required';
      if (Object.keys(row).length > 0) itemValidationErrors[idx] = row;
    });

    const paid = parseFloat(invoiceData.amount_paid_at_sale) || 0;
    if (paid > grandTotal) {
      validationErrors.amount_paid_at_sale = `Cannot exceed Grand Total (${formatPkr(grandTotal)})`;
    }

    setErrors(validationErrors);
    setItemErrors(itemValidationErrors);
    return Object.keys(validationErrors).length === 0 && Object.keys(itemValidationErrors).length === 0;
  };

  // ── Submit ──
  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) return;

    try {
      setIsSaving(true);
      const items = invoiceItems.map((item) => ({
        product_id: parseInt(item.product_id),
        product_type: item.product_type,                     // include type
        quantity: parseFloat(item.quantity),
        price_per_product: parseFloat(item.price_per_product),
        trolley_rent_per_product: parseFloat(item.trolley_rent_per_product) || 0,
      }));

      const saleData = {
        customer_id: parseInt(invoiceData.customer_id),
        sale_date: invoiceData.sale_date,
        notes: invoiceData.notes.trim(),
        amount_paid_at_sale: parseFloat(invoiceData.amount_paid_at_sale) || 0,
        items,
      };

      const createdSaleResult = await window.api.sale.create(saleData);
      setCreatedSale(createdSaleResult);
      setShowInvoiceSuccess(true);
    } catch (error) {
      console.error('Failed to create sale:', error);
      setErrors((prev) => ({
        ...prev,
        general: error.message || 'Failed to save invoice. Please try again.',
      }));
    } finally {
      setIsSaving(false);
    }
  };

  const handleViewInvoice = () => {
    if (createdSale?.id) navigate(`/sales/${createdSale.id}`);
    else if (createdSale?.saleId) navigate(`/sales/${createdSale.saleId}`);
  };

  const handlePrintInvoice = () => window.print();

  const handleCloseSuccess = () => {
    setShowInvoiceSuccess(false);
    navigate('/sales');
  };

  const inputClasses = (field, extraClasses = '') =>
    [
      'w-full bg-surface-container-low border rounded-lg px-4 py-3 text-sm text-on-surface outline-none transition-all',
      'focus:ring-2 focus:ring-primary focus:border-transparent placeholder:text-on-surface-variant/50',
      errors[field] ? 'border-error ring-1 ring-error' : 'border-outline-variant',
      extraClasses,
    ].join(' ');

  const itemInputClasses = (hasError, extraClasses = '') =>
    [
      'w-full bg-surface-container-low border rounded-lg px-3 py-2.5 text-sm text-on-surface outline-none transition-all',
      'focus:ring-2 focus:ring-primary focus:border-transparent placeholder:text-on-surface-variant/50',
      hasError ? 'border-error ring-1 ring-error' : 'border-outline-variant',
      extraClasses,
    ].join(' ');

  const formatPkr = (amount) => {
    if (amount === null || amount === undefined || isNaN(amount)) return 'Rs. 0';
    return `Rs. ${Number(amount).toLocaleString('en-IN')}`;
  };

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col gap-5 animate-in">
      {/* ── Header ── */}
      <div className="flex items-center gap-4 shrink-0">
        <button
          onClick={() => navigate('/sales')}
          className="p-2 rounded-lg hover:bg-surface-container-low transition-colors text-on-surface-variant"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-on-surface tracking-tight">New Sale</h1>
          <p className="text-sm text-on-surface-variant mt-0.5">Create a multi-product invoice</p>
        </div>
      </div>

      {errors.general && (
        <div className="px-4 py-3 bg-error/10 border border-error/20 rounded-lg text-sm text-error flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          {errors.general}
        </div>
      )}

      {/* ── Form ── */}
      <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0">
        <div className="grid grid-cols-12 gap-6 flex-1 min-h-0">
          {/* Left: Invoice Form */}
          <div className="col-span-8 bg-surface-container-lowest rounded-xl border border-outline-variant p-6 overflow-y-auto">
            {/* Customer & Date */}
            <div className="grid grid-cols-2 gap-5 mb-6">
              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2">
                  Customer <span className="text-error">*</span>
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-3 w-4 h-4 text-on-surface-variant" />
                  <select
                    value={invoiceData.customer_id}
                    onChange={(e) => handleInvoiceChange('customer_id', e.target.value)}
                    className={`${inputClasses('customer_id')} pl-10 appearance-none cursor-pointer`}
                    disabled={isSaving}
                  >
                    <option value="">Select customer...</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                {errors.customer_id && (
                  <p className="text-xs text-error mt-1.5 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> {errors.customer_id}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2">
                  Sale Date <span className="text-error">*</span>
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-3 w-4 h-4 text-on-surface-variant" />
                  <input
                    type="date"
                    value={invoiceData.sale_date}
                    onChange={(e) => handleInvoiceChange('sale_date', e.target.value)}
                    className={`${inputClasses('sale_date')} pl-10`}
                    disabled={isSaving}
                  />
                </div>
              </div>
            </div>

            {/* ── Invoice Items ── */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-on-surface flex items-center gap-2">
                  <Package className="w-4 h-4 text-primary" />
                  Items
                </h3>
                <span className="text-[10px] text-on-surface-variant bg-surface-container-high px-2 py-0.5 rounded-full">
                  {invoiceItems.length} item{invoiceItems.length !== 1 ? 's' : ''}
                </span>
              </div>

              {/* Table Header */}
              <div className="grid grid-cols-12 gap-3 mb-2 px-3">
                <div className="col-span-2 text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
                  Type
                </div>
                <div className="col-span-3 text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
                  Product
                </div>
                <div className="col-span-2 text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
                  Quantity
                </div>
                <div className="col-span-2 text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
                  Price / Unit
                </div>
                <div className="col-span-2 text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
                  Trolley Rent <span className="font-normal normal-case">(per product)</span>
                </div>
                <div className="col-span-1" />
              </div>

              {/* Helper text */}
              <div className="px-3 mb-2">
                <p className="text-[10px] text-on-surface-variant/70 flex items-center gap-1">
                  <Info className="w-3 h-3" />
                  Trolley rent is charged per product unit. Leave blank if not applicable.
                </p>
              </div>

              {/* Item Rows */}
              <div className="space-y-3">
                {invoiceItems.map((item, index) => {
                  const { productTotal, trolleyRentTotal, lineTotal } = calculateItemTotals(item);
                  return (
                    <div
                      key={index}
                      className="grid grid-cols-12 gap-3 p-3 bg-surface-container-low rounded-xl border border-outline-variant/50 hover:border-primary/20 transition-colors"
                    >
                      {/* Product Type */}
                      <div className="col-span-2">
                        <select
                          value={item.product_type}
                          onChange={(e) => handleItemChange(index, 'product_type', e.target.value)}
                          className={itemInputClasses(false, 'appearance-none cursor-pointer')}
                          disabled={isSaving}
                        >
                          <option value="trolley">Trolley</option>
                          <option value="dumper">Dumper</option>
                        </select>
                      </div>

                      {/* Product Select */}
                      <div className="col-span-3">
                        <select
                          value={item.product_id}
                          onChange={(e) => handleItemChange(index, 'product_id', e.target.value)}
                          className={itemInputClasses(!!itemErrors[index]?.product_id, 'appearance-none cursor-pointer')}
                          disabled={isSaving}
                        >
                          <option value="">Select product...</option>
                          {products.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                        {item.product_id && !itemErrors[index]?.product_id && (
                          <p className="text-[10px] text-primary mt-1 flex items-center gap-1">
                            <Info className="w-3 h-3" />
                            Price: {formatPkr(parseFloat(item.price_per_product) || 0)}
                          </p>
                        )}
                      </div>

                      {/* Quantity – no spinner */}
                      <div className="col-span-2">
                        <input
                          type="text"
                          inputMode="decimal"
                          placeholder="0"
                          value={item.quantity}
                          onChange={(e) => handleItemChange(index, 'quantity', e.target.value)}
                          className={itemInputClasses(!!itemErrors[index]?.quantity, 'font-mono-amount')}
                          disabled={isSaving}
                        />
                      </div>

                      {/* Price per Product – no spinner */}
                      <div className="col-span-2">
                        <input
                          type="text"
                          inputMode="decimal"
                          placeholder="0.00"
                          value={item.price_per_product}
                          onChange={(e) => handleItemChange(index, 'price_per_product', e.target.value)}
                          className={itemInputClasses(!!itemErrors[index]?.price_per_product, 'font-mono-amount')}
                          disabled={isSaving}
                        />
                      </div>

                      {/* Trolley Rent per Product – no spinner */}
                      <div className="col-span-2">
                        <input
                          type="text"
                          inputMode="decimal"
                          placeholder="0"
                          value={item.trolley_rent_per_product}
                          onChange={(e) => handleItemChange(index, 'trolley_rent_per_product', e.target.value)}
                          className={itemInputClasses(false, 'font-mono-amount')}
                          disabled={isSaving}
                        />
                      </div>

                      {/* Line Total (display only) */}
                      <div className="col-span-1 flex items-center justify-end">
                        <span className="text-sm font-bold font-mono-amount text-on-surface">
                          {formatPkr(lineTotal)}
                        </span>
                      </div>

                      {/* Remove Button (hidden, col-span-0 for spacing) */}
                      <div className="col-span-0 flex items-center justify-center">
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(index)}
                          disabled={invoiceItems.length <= 1 || isSaving}
                          className="p-1.5 rounded-lg text-on-surface-variant hover:text-error hover:bg-error/10 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                          title="Remove item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Add Item Button */}
              <button
                type="button"
                onClick={handleAddItem}
                disabled={isSaving}
                className="mt-3 flex items-center gap-2 px-4 py-2.5 rounded-lg border border-dashed border-primary/40 text-sm font-semibold text-primary hover:bg-primary/5 transition-colors"
              >
                <Plus className="w-4 h-4" />
                Add Item
              </button>
            </div>

            {/* Amount Paid & Notes */}
            <div className="grid grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2">
                  Amount Paid Now
                </label>
                <div className="relative">
                  <Banknote className="absolute left-3 top-3 w-4 h-4 text-on-surface-variant" />
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="0.00"
                    value={invoiceData.amount_paid_at_sale}
                    onChange={(e) => handleInvoiceChange('amount_paid_at_sale', e.target.value)}
                    className={`${inputClasses('amount_paid_at_sale')} pl-10 font-mono-amount`}
                    disabled={isSaving}
                  />
                </div>
                {errors.amount_paid_at_sale && (
                  <p className="text-xs text-error mt-1.5 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> {errors.amount_paid_at_sale}
                  </p>
                )}
                {grandTotal > 0 && !errors.amount_paid_at_sale && (
                  <p className="text-[10px] text-on-surface-variant/60 mt-1">
                    Max: {formatPkr(grandTotal)}. Leave empty if nothing paid now.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2">
                  Notes <span className="text-on-surface-variant/50 font-normal">(Optional)</span>
                </label>
                <div className="relative">
                  <FileText className="absolute left-3 top-3 w-4 h-4 text-on-surface-variant" />
                  <textarea
                    rows={3}
                    placeholder="Additional details..."
                    value={invoiceData.notes}
                    onChange={(e) => handleInvoiceChange('notes', e.target.value)}
                    className={`${inputClasses('notes')} pl-10 resize-none`}
                    disabled={isSaving}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right: Summary */}
          <div className="col-span-4 flex flex-col gap-4">
            <div className="bg-surface-container-lowest rounded-xl border border-outline-variant p-6">
              <h3 className="text-sm font-bold text-on-surface flex items-center gap-2 mb-5">
                <Calculator className="w-4 h-4 text-primary" />
                Invoice Summary
              </h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-on-surface-variant">Subtotal</span>
                  <span className="text-sm font-mono-amount font-semibold text-on-surface">
                    {formatPkr(subtotal)}
                  </span>
                </div>
                {totalTrolleyRent > 0 && (
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-on-surface-variant">Total Trolley Rent</span>
                    <span className="text-sm font-mono-amount font-semibold text-error">
                      + {formatPkr(totalTrolleyRent)}
                    </span>
                  </div>
                )}
                <div className="h-px bg-outline-variant/50" />
                <div className="flex justify-between items-center">
                  <span className="text-sm font-bold text-on-surface">Grand Total</span>
                  <span className="text-lg font-bold font-mono-amount text-primary">
                    {formatPkr(grandTotal)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-on-surface-variant">Amount Paid</span>
                  <span className="text-sm font-mono-amount font-semibold text-primary">
                    {formatPkr(amountPaid)}
                  </span>
                </div>
                <div className="h-px bg-outline-variant/50" />
                <div className="flex justify-between items-center">
                  <span className="text-sm font-bold text-on-surface">Remaining Balance</span>
                  <span
                    className={`text-lg font-bold font-mono-amount ${
                      remainingBalance > 0 ? 'text-error' : 'text-primary'
                    }`}
                  >
                    {formatPkr(remainingBalance)}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-primary rounded-xl p-5 relative overflow-hidden">
              <Receipt className="absolute -right-3 -bottom-3 w-20 h-20 text-white/10" />
              <p className="text-[10px] font-bold text-primary-fixed uppercase tracking-wider mb-1">
                Invoice Status
              </p>
              <p className="text-xl font-bold text-white">
                {remainingBalance === 0 && grandTotal > 0
                  ? 'Fully Paid'
                  : amountPaid > 0
                  ? 'Partially Paid'
                  : grandTotal > 0
                  ? 'Unpaid'
                  : '—'}
              </p>
              <p className="text-xs text-primary-fixed/80 mt-1">
                {remainingBalance > 0
                  ? `${formatPkr(remainingBalance)} remaining`
                  : grandTotal > 0
                  ? 'No outstanding amount'
                  : 'Add items to see status'}
              </p>
            </div>

            <div className="p-4 bg-surface-container-low rounded-lg border border-outline-variant/50">
              <p className="text-xs text-on-surface-variant">
                <span className="font-semibold">Auto-generated:</span> Invoice number and status will be created automatically.
              </p>
            </div>
          </div>
        </div>

        {/* ── Actions ── */}
        <div className="flex items-center gap-3 mt-5 shrink-0">
          <button
            type="button"
            onClick={() => navigate('/sales')}
            disabled={isSaving}
            className="px-6 py-2.5 rounded-lg border border-outline-variant text-sm font-semibold text-on-surface-variant hover:bg-surface-container-low transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving || grandTotal <= 0}
            className="flex items-center gap-2 px-6 py-2.5 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:opacity-90 active:scale-95 transition-all shadow-sm disabled:opacity-70"
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                Save Invoice
              </>
            )}
          </button>
        </div>
      </form>

      {/* Invoice Success Dialog */}
      {showInvoiceSuccess && createdSale && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant shadow-2xl w-[440px] animate-in scale-95">
            <div className="px-6 pt-6 pb-4 text-center">
              <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                <Receipt className="w-7 h-7 text-primary" />
              </div>
              <h2 className="text-lg font-bold text-on-surface">Invoice Created</h2>
              <p className="text-sm text-on-surface-variant mt-1">Multi-product sale recorded successfully</p>
            </div>

            <div className="px-6 py-4 bg-surface-container-low mx-4 rounded-xl border border-outline-variant/50 space-y-3">
              <div className="text-center mb-3">
                <p className="text-[10px] text-on-surface-variant uppercase tracking-wider">Invoice Number</p>
                <p className="text-xl font-bold font-mono-amount text-primary tracking-tight">
                  {createdSale.invoice_number}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-center">
                <div>
                  <p className="text-[10px] text-on-surface-variant uppercase tracking-wider">Grand Total</p>
                  <p className="text-sm font-bold font-mono-amount text-on-surface">
                    {formatPkr(createdSale.total_amount)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-on-surface-variant uppercase tracking-wider">Amount Paid</p>
                  <p className="text-sm font-bold font-mono-amount text-primary">
                    {formatPkr(createdSale.amount_paid_at_sale)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-center">
                <div>
                  <p className="text-[10px] text-on-surface-variant uppercase tracking-wider">Remaining Balance</p>
                  <p className="text-sm font-bold font-mono-amount text-error">
                    {formatPkr(createdSale.balance_due)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-on-surface-variant uppercase tracking-wider">Status</p>
                  <span
                    className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-tight ${
                      createdSale.invoice_status === 'PAID'
                        ? 'bg-primary/10 text-primary'
                        : createdSale.invoice_status === 'PARTIALLY_PAID'
                        ? 'bg-secondary/10 text-secondary'
                        : 'bg-error/10 text-error'
                    }`}
                  >
                    {createdSale.invoice_status.replace('_', ' ')}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-4 space-y-2">
              <button
                onClick={handleViewInvoice}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:opacity-90 active:scale-95 transition-all"
              >
                <Eye className="w-4 h-4" /> View Invoice
              </button>
              <button
                onClick={handlePrintInvoice}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-outline-variant text-sm font-semibold text-on-surface hover:bg-surface-container-low transition-colors"
              >
                <Printer className="w-4 h-4" /> Print Invoice
              </button>
              <button
                onClick={handleCloseSuccess}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold text-on-surface-variant hover:text-on-surface transition-colors"
              >
                <X className="w-4 h-4" /> Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AddSale;