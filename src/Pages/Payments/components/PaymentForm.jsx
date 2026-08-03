// src/pages/Payments/components/PaymentForm.jsx
import {
  Banknote, Calendar, CreditCard, Receipt, Save, Loader2, AlertCircle, Wallet, Package,
} from 'lucide-react';
import { BalanceSummary } from './BalanceSummary';
import { formatPkr } from '../../../utils/formatters';

export const PaymentForm = ({
  form,
  errors,
  onChange,
  onSubmit,
  unpaidSales,               // only unpaid/partially paid sales
  currentBalance,
  newBalance,
  isSubmitting,
  onCancel,
  minimumAllowedDate,
}) => {
  const inputClasses = (field, extra = '') =>
    [
      'w-full bg-surface-container-low border rounded-lg px-4 py-3 text-sm text-on-surface outline-none transition-all',
      'focus:ring-2 focus:ring-primary focus:border-transparent placeholder:text-on-surface-variant/50',
      errors[field] ? 'border-error ring-1 ring-error' : 'border-outline-variant',
      extra,
    ].join(' ');

  return (
    <form onSubmit={onSubmit} className="bg-surface-container-lowest rounded-xl border border-outline-variant p-6">
      <h3 className="text-sm font-bold text-on-surface flex items-center gap-2 mb-5">
        <Wallet className="w-4 h-4 text-primary" /> New Payment Entry
      </h3>

      <div className="grid grid-cols-2 gap-5">
        <div className="col-span-2">
          <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2">
            Allocate Against Invoice
          </label>
          <div className="relative">
            <Package className="absolute left-3 top-3 w-4 h-4 text-on-surface-variant" />
            <select
              value={form.sale_id}
              onChange={(e) => onChange('sale_id', e.target.value)}
              className={`${inputClasses('sale_id')} pl-10 appearance-none cursor-pointer`}
            >
              <option value="">Auto Allocate (FIFO — Oldest Unpaid First)</option>
              {unpaidSales.map((sale) => {
                const balanceDue = sale.balance_due ?? (sale.total_amount - (sale.total_paid ?? sale.amount_paid_at_sale ?? 0));
                return (
                  <option key={sale.id} value={sale.id}>
                    #{sale.invoice_number} —{' '}
                    {new Date(sale.sale_date).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                    })}{' '}
                    — {sale.product_type || '—'} — Due: {formatPkr(balanceDue)}
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2">
            Amount Received <span className="text-error">*</span>
          </label>
          <div className="relative">
            <Banknote className="absolute left-3 top-3 w-4 h-4 text-on-surface-variant" />
            <input
              type="number"
              min="1"
              max={currentBalance}
              placeholder="0"
              value={form.amount}
              onChange={(e) => onChange('amount', e.target.value)}
              className={`${inputClasses('amount')} pl-10 font-mono-amount`}
            />
          </div>
          {errors.amount && (
            <p className="text-xs text-error mt-1.5 flex items-center gap-1">
              <AlertCircle className="w-3 h-3" /> {errors.amount}
            </p>
          )}
        </div>

        <div>
          <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2">
            Payment Date <span className="text-error">*</span>
          </label>
          <div className="relative">
            <Calendar className="absolute left-3 top-3 w-4 h-4 text-on-surface-variant" />
            <input
              type="date"
              value={form.payment_date}
              onChange={(e) => onChange('payment_date', e.target.value)}
              min={minimumAllowedDate || undefined}
              className={`${inputClasses('payment_date')} pl-10`}
            />
          </div>
          {minimumAllowedDate && (
            <p className="text-[10px] text-on-surface-variant mt-1">
              Earliest allowed: {new Date(minimumAllowedDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
            </p>
          )}
        </div>

        <div>
          <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2">
            Payment Method <span className="text-error">*</span>
          </label>
          <div className="relative">
            <CreditCard className="absolute left-3 top-3 w-4 h-4 text-on-surface-variant" />
            <select
              value={form.payment_method}
              onChange={(e) => onChange('payment_method', e.target.value)}
              className={`${inputClasses('payment_method')} pl-10 appearance-none cursor-pointer`}
            >
              <option value="cash">Cash</option>
              <option value="bank_transfer">Bank Transfer</option>
              <option value="cheque">Cheque</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2">
            Reference Number
            {form.payment_method !== 'cash' && <span className="text-error"> *</span>}
          </label>
          <div className="relative">
            <Receipt className="absolute left-3 top-3 w-4 h-4 text-on-surface-variant" />
            <input
              type="text"
              placeholder={form.payment_method === 'cash' ? 'Optional for cash' : 'Required...'}
              value={form.reference_number}
              onChange={(e) => onChange('reference_number', e.target.value)}
              className={`${inputClasses('reference_number')} pl-10`}
            />
          </div>
          {errors.reference_number && (
            <p className="text-xs text-error mt-1.5 flex items-center gap-1">
              <AlertCircle className="w-3 h-3" /> {errors.reference_number}
            </p>
          )}
        </div>

        <div className="col-span-2">
          <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2">
            Notes
          </label>
          <textarea
            rows={2}
            placeholder="Additional details..."
            value={form.notes}
            onChange={(e) => onChange('notes', e.target.value)}
            className={`${inputClasses('notes')} resize-none`}
          />
        </div>
      </div>

      <div className="mt-6">
        <BalanceSummary
          currentBalance={currentBalance}
          paymentAmount={form.amount}
          newBalance={newBalance}
        />
      </div>

      <div className="flex items-center gap-3 mt-5">
        <button
          type="button"
          onClick={onCancel}
          className="px-6 py-2.5 rounded-lg border border-outline-variant text-sm font-semibold text-on-surface-variant hover:bg-surface-container-low transition-colors"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={!form.amount || parseFloat(form.amount) <= 0 || isSubmitting}
          className="flex items-center gap-2 px-6 py-2.5 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:opacity-90 active:scale-95 transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          {isSubmitting ? 'Recording...' : 'Record Payment'}
        </button>
      </div>
    </form>
  );
};