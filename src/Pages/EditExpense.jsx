import { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Wallet,
  FileText,
  Calendar,
  Banknote,
  CreditCard,
  AlertCircle,
  Save,
  Loader2,
  Fuel,
  Wrench,
  Users,
  Zap,
  Home,
  Package,
  UtensilsCrossed,
  CircleEllipsis,
} from 'lucide-react';
import { SuccessDialog } from '../components/SuccessDialog';
import { ConfirmationDialog } from '../components/ConfirmationDialog';

const EditExpense = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const expenseId = parseInt(id);
  const dateInputRef = useRef(null);

  const [formData, setFormData] = useState({
    description: '',
    category: '',
    expense_date: '',
    amount: '',
    payment_method: 'cash',
    notes: '',
  });
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [updatedExpense, setUpdatedExpense] = useState(null);

  // Category configuration – includes Kitchen and Extra Expense
  const categoryConfig = [
    { id: 'fuel', label: 'Fuel', icon: Fuel },
    { id: 'maintenance', label: 'Maintenance', icon: Wrench },
    { id: 'labor', label: 'Labor', icon: Users },
    { id: 'utility', label: 'Utility', icon: Zap },
    { id: 'rent', label: 'Rent', icon: Home },
    { id: 'kitchen', label: 'Kitchen', icon: UtensilsCrossed },
    { id: 'extra', label: 'Extra Expense', icon: CircleEllipsis },
    { id: 'other', label: 'Other', icon: Package },
  ];

  useEffect(() => {
    const loadExpense = async () => {
      try {
        setIsLoading(true);
        const expense = await window.api.expense.getById(expenseId);
        if (!expense) {
          navigate('/expenses');
          return;
        }
        setFormData({
          description: expense.description || '',
          category: expense.category || '',
          expense_date: expense.expense_date || '',
          amount: expense.amount?.toString() || '',
          payment_method: expense.payment_method || 'cash',
          notes: expense.notes || '',
        });
      } catch (error) {
        console.error('Failed to load expense:', error);
        setErrors({ general: 'Failed to load expense details.' });
      } finally {
        setIsLoading(false);
      }
    };
    loadExpense();
  }, [expenseId, navigate]);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const validate = () => {
    const validationErrors = {};

    if (!formData.description.trim()) {
      validationErrors.description = 'Description is required';
    }
    if (!formData.category) {
      validationErrors.category = 'Category is required';
    }
    const expenseAmount = parseFloat(formData.amount);
    if (!formData.amount || isNaN(expenseAmount) || expenseAmount <= 0) {
      validationErrors.amount = 'Enter a valid positive amount';
    }

    setErrors(validationErrors);
    return Object.keys(validationErrors).length === 0;
  };

  // First step: validate and show confirmation dialog
  const handleSubmit = (event) => {
    event.preventDefault();
    if (!validate()) return;
    setShowConfirm(true);
  };

  // Second step: actual update after confirmation
  const handleConfirmUpdate = async () => {
    setShowConfirm(false);
    try {
      setIsSaving(true);

      const expenseData = {
        description: formData.description.trim(),
        category: formData.category,
        expense_date: formData.expense_date,
        amount: parseFloat(formData.amount),
        payment_method: formData.payment_method,
        notes: formData.notes.trim(),
      };

      const updated = await window.api.expense.update(expenseId, expenseData);
      setUpdatedExpense(updated);
      setShowSuccess(true);
    } catch (error) {
      console.error('Failed to update expense:', error);
      setErrors((prev) => ({
        ...prev,
        general: error.message || 'Failed to update expense. Please try again.',
      }));
    } finally {
      setIsSaving(false);
    }
  };

  const handleSuccessClose = () => {
    setShowSuccess(false);
    navigate('/expenses');
  };

  const inputClasses = (field, extraClasses = '') =>
    [
      'w-full bg-surface-container-low border rounded-lg px-4 py-3 text-sm text-on-surface outline-none transition-all',
      'focus:ring-2 focus:ring-primary focus:border-transparent placeholder:text-on-surface-variant/50',
      errors[field] ? 'border-error ring-1 ring-error' : 'border-outline-variant',
      extraClasses,
    ].join(' ');

  const formatPkr = (amount) => {
    if (!amount) return 'Rs. 0';
    return `Rs. ${Number(amount).toLocaleString('en-PK')}`;
  };

  const formatDate = (dateString) => {
    if (!dateString) return '—';
    return new Date(dateString).toLocaleDateString('en-PK', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const selectedCategory = categoryConfig.find((cat) => cat.id === formData.category);

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col gap-5 animate-in">
      {/* Header */}
      <div className="flex items-center gap-4 shrink-0">
        <button
          onClick={() => navigate('/expenses')}
          className="p-2 rounded-lg hover:bg-surface-container-low transition-colors text-on-surface-variant"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-on-surface tracking-tight">Edit Expense</h1>
          <p className="text-sm text-on-surface-variant mt-0.5">Update expense details</p>
        </div>
      </div>

      {/* General Error */}
      {errors.general && (
        <div className="px-4 py-3 bg-error/10 border border-error/20 rounded-lg text-sm text-error flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          {errors.general}
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="flex-1 flex flex-col">
        <div className="grid grid-cols-12 gap-6 flex-1 min-h-0">
          {/* Left: Form Fields */}
          <div className="col-span-7 bg-surface-container-lowest rounded-xl border border-outline-variant p-6 overflow-auto">
            <div className="grid grid-cols-2 gap-5">
              {/* Description */}
              <div className="col-span-2">
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2">
                  Description <span className="text-error">*</span>
                </label>
                <div className="relative">
                  <FileText className="absolute left-3 top-3 w-4 h-4 text-on-surface-variant" />
                  <input
                    type="text"
                    placeholder="e.g. Diesel Supply Refill"
                    value={formData.description}
                    onChange={(e) => handleChange('description', e.target.value)}
                    className={`${inputClasses('description')} pl-10`}
                    disabled={isSaving}
                  />
                </div>
                {errors.description && (
                  <p className="text-xs text-error mt-1.5 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> {errors.description}
                  </p>
                )}
              </div>

              {/* Category */}
              <div className="col-span-2">
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2">
                  Category <span className="text-error">*</span>
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {categoryConfig.map((category) => {
                    const CategoryIcon = category.icon;
                    const isSelected = formData.category === category.id;
                    return (
                      <button
                        key={category.id}
                        type="button"
                        onClick={() => handleChange('category', category.id)}
                        disabled={isSaving}
                        className={[
                          'flex items-center gap-2 px-3 py-2.5 rounded-lg border text-xs font-semibold transition-all',
                          isSelected
                            ? 'bg-primary text-on-primary border-primary shadow-sm'
                            : 'bg-surface-container-low border-outline-variant text-on-surface-variant hover:border-primary/50 hover:bg-surface-container-high',
                        ].join(' ')}
                      >
                        <CategoryIcon className="w-4 h-4" />
                        {category.label}
                      </button>
                    );
                  })}
                </div>
                {errors.category && (
                  <p className="text-xs text-error mt-1.5 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> {errors.category}
                  </p>
                )}
              </div>

              {/* Date – with clickable calendar icon */}
              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2">
                  Date <span className="text-error">*</span>
                </label>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => dateInputRef.current?.showPicker?.()}
                    className="absolute left-3 top-3 w-4 h-4 text-on-surface-variant cursor-pointer"
                    tabIndex={-1}
                  >
                    <Calendar className="w-4 h-4" />
                  </button>
                  <input
                    ref={dateInputRef}
                    type="date"
                    value={formData.expense_date}
                    onChange={(e) => handleChange('expense_date', e.target.value)}
                    className={`${inputClasses('expense_date')} pl-10`}
                    disabled={isSaving}
                  />
                </div>
              </div>

              {/* Amount – text input, no spinners */}
              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2">
                  Amount <span className="text-error">*</span>
                </label>
                <div className="relative">
                  <Banknote className="absolute left-3 top-3 w-4 h-4 text-on-surface-variant" />
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="0.00"
                    value={formData.amount}
                    onChange={(e) => handleChange('amount', e.target.value)}
                    className={`${inputClasses('amount')} pl-10 font-mono-amount`}
                    disabled={isSaving}
                  />
                </div>
                {errors.amount && (
                  <p className="text-xs text-error mt-1.5 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> {errors.amount}
                  </p>
                )}
              </div>

              {/* Payment Method */}
              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2">
                  Payment Method
                </label>
                <div className="relative">
                  <CreditCard className="absolute left-3 top-3 w-4 h-4 text-on-surface-variant" />
                  <select
                    value={formData.payment_method}
                    onChange={(e) => handleChange('payment_method', e.target.value)}
                    className={`${inputClasses('payment_method')} pl-10 appearance-none cursor-pointer`}
                    disabled={isSaving}
                  >
                    <option value="cash">Cash</option>
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="cheque">Cheque</option>
                    <option value="vendor_credit">Vendor Credit</option>
                  </select>
                </div>
              </div>

              {/* Notes */}
              <div className="col-span-2">
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2">
                  Notes <span className="text-on-surface-variant/50 font-normal">(Optional)</span>
                </label>
                <textarea
                  rows={3}
                  placeholder="Additional details about this expense..."
                  value={formData.notes}
                  onChange={(e) => handleChange('notes', e.target.value)}
                  className={`${inputClasses('notes')} resize-none`}
                  disabled={isSaving}
                />
              </div>
            </div>
          </div>

          {/* Right: Summary Preview */}
          <div className="col-span-5 flex flex-col gap-4">
            <div className="bg-error/5 rounded-xl border border-error/10 p-6">
              <p className="text-[10px] font-bold text-error uppercase tracking-wider mb-2">
                Expense Amount
              </p>
              <p className="text-3xl font-bold font-mono-amount text-error">
                {formatPkr(formData.amount)}
              </p>
              <div className="mt-4 space-y-2.5">
                <div className="flex justify-between text-sm">
                  <span className="text-on-surface-variant">Category</span>
                  <span className="font-semibold text-on-surface capitalize">
                    {selectedCategory?.label || '—'}
                  </span>
                </div>
                <div className="h-px bg-outline-variant/30" />
                <div className="flex justify-between text-sm">
                  <span className="text-on-surface-variant">Date</span>
                  <span className="font-semibold text-on-surface font-mono-amount">
                    {formatDate(formData.expense_date)}
                  </span>
                </div>
                <div className="h-px bg-outline-variant/30" />
                <div className="flex justify-between text-sm">
                  <span className="text-on-surface-variant">Method</span>
                  <span className="font-semibold text-on-surface capitalize">
                    {formData.payment_method.replace('_', ' ')}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-4 bg-surface-container-low rounded-lg border border-outline-variant/50">
              <p className="text-xs text-on-surface-variant leading-relaxed">
                <span className="font-semibold">Last updated:</span> Changes will be saved immediately after confirmation.
              </p>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3 mt-5 shrink-0">
          <button
            type="button"
            onClick={() => navigate('/expenses')}
            disabled={isSaving}
            className="px-6 py-2.5 rounded-lg border border-outline-variant text-sm font-semibold text-on-surface-variant hover:bg-surface-container-low transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving}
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
                Update Expense
              </>
            )}
          </button>
        </div>
      </form>

      {/* Confirmation Dialog – shown before updating */}
      <ConfirmationDialog
        isOpen={showConfirm}
        onClose={() => setShowConfirm(false)}
        onConfirm={handleConfirmUpdate}
        title="Confirm Update"
        description="Are you sure you want to update this expense with the new details?"
        confirmLabel="Update"
        cancelLabel="Cancel"
        variant="warning"
        isLoading={isSaving}
        details={[
          { label: 'Description', value: formData.description },
          { label: 'Category', value: selectedCategory?.label || formData.category },
          { label: 'Amount', value: formatPkr(formData.amount) },
          { label: 'Date', value: formatDate(formData.expense_date) },
          { label: 'Method', value: formData.payment_method.replace('_', ' ') },
        ]}
      />

      {/* Success Dialog */}
      <SuccessDialog
        isOpen={showSuccess}
        onClose={handleSuccessClose}
        title="Expense Updated"
        message="The expense has been updated successfully."
        autoClose={true}
        autoCloseDuration={3000}
        details={
          updatedExpense
            ? [
                { label: 'Description', value: updatedExpense.description },
                { label: 'Category', value: categoryConfig.find((c) => c.id === updatedExpense.category)?.label || updatedExpense.category },
                { label: 'Amount', value: formatPkr(updatedExpense.amount) },
                { label: 'Date', value: formatDate(updatedExpense.expense_date) },
              ]
            : []
        }
      />
    </div>
  );
};

export default EditExpense;