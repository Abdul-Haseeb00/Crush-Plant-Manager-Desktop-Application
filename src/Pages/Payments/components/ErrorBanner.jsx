import { AlertCircle } from 'lucide-react';

export const ErrorBanner = ({ message }) => (
  <div className="p-3 bg-error/10 text-error rounded-lg text-sm flex items-center gap-2">
    <AlertCircle className="w-4 h-4" /> {message}
  </div>
);