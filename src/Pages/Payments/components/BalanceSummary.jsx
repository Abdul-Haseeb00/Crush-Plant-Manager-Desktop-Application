import { formatPkr } from '../../../utils/formatters';

export const BalanceSummary = ({ currentBalance, paymentAmount, newBalance }) => (
  <div className="p-4 bg-surface-container-low rounded-lg border border-outline-variant/50">
    <div className="flex items-center justify-between mb-3">
      <span className="text-sm text-on-surface-variant">Current Balance</span>
      <span className="text-sm font-bold font-mono-amount text-error">
        {formatPkr(currentBalance)}
      </span>
    </div>
    <div className="flex items-center justify-between mb-3">
      <span className="text-sm text-on-surface-variant">Payment Amount</span>
      <span className="text-sm font-bold font-mono-amount text-primary">
        - {paymentAmount ? formatPkr(parseFloat(paymentAmount)) : 'PKR 0'}
      </span>
    </div>
    <div className="h-px bg-outline-variant/50" />
    <div className="flex items-center justify-between mt-3">
      <span className="text-sm font-bold text-on-surface">New Balance</span>
      <span
        className={`text-lg font-bold font-mono-amount ${
          newBalance > 0 ? 'text-error' : 'text-primary'
        }`}
      >
        {formatPkr(Math.max(0, newBalance))}
      </span>
    </div>
  </div>
);