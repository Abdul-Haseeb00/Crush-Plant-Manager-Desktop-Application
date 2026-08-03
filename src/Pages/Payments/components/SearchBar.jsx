import { Search } from 'lucide-react';

export const SearchBar = ({
  value,
  onChange,
  placeholder = 'Search customer by name or phone...',
}) => (
  <div className="flex items-center bg-surface-container-low rounded-lg px-3 py-2 border border-outline-variant max-w-md">
    <Search className="w-4 h-4 text-on-surface-variant mr-2" />
    <input
      type="text"
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="bg-transparent border-none outline-none text-sm w-full text-on-surface placeholder:text-on-surface-variant/50"
    />
  </div>
);