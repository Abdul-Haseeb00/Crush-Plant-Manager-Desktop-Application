import { Loader2 } from 'lucide-react';

export const LoadingScreen = () => (
  <div className="flex-1 flex items-center justify-center">
    <Loader2 className="w-8 h-8 text-primary animate-spin" />
  </div>
);