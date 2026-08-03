import { ChevronRight } from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import { formatPkr } from '../../../utils/formatters';

export const CustomerCard = ({ customer, onSelect }) => (
  <div
    onClick={() => onSelect(customer)}
    className="bg-surface-container-lowest rounded-xl border border-outline-variant p-5 hover:shadow-md hover:border-primary/30 transition-all cursor-pointer group"
  >
    <div className="flex items-start justify-between mb-3">
      <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
        {customer.name
          .split(' ')
          .map((n) => n[0])
          .join('')
          .slice(0, 2)}
      </div>
      <StatusBadge status={customer.status} />
    </div>

    <h3 className="font-bold text-on-surface text-sm mb-1 group-hover:text-primary transition-colors">
      {customer.name}
    </h3>
    <p className="text-xs text-on-surface-variant mb-3">{customer.phone}</p>

    <div className="grid grid-cols-2 gap-2 mb-3">
      <div className="bg-surface-container-low rounded-lg p-2">
        <p className="text-[9px] text-on-surface-variant uppercase tracking-wider">Total Paid</p>
        <p className="text-xs font-bold font-mono-amount text-primary">{formatPkr(customer.totalPaid)}</p>
      </div>
      <div className="bg-surface-container-low rounded-lg p-2">
        <p className="text-[9px] text-on-surface-variant uppercase tracking-wider">Balance</p>
        <p className="text-xs font-bold font-mono-amount text-error">{formatPkr(customer.balance)}</p>
      </div>
    </div>

    <div className="flex items-center justify-between pt-2 border-t border-outline-variant/50">
      <p className="text-[10px] text-on-surface-variant">Last: {customer.lastPayment}</p>
      <ChevronRight className="w-4 h-4 text-on-surface-variant group-hover:text-primary transition-colors" />
    </div>
  </div>
);