import { User } from 'lucide-react';

export const EmptyState = ({ message = 'No customers found', icon: Icon = User }) => (
  <div className="flex-1 flex flex-col items-center justify-center text-on-surface-variant">
    <Icon className="w-12 h-12 mb-3 opacity-40" />
    <p className="text-sm font-medium">{message}</p>
  </div>
);