import { CustomerCard } from './CustomerCard';

export const CustomerList = ({ customers, onSelect }) => (
  <div className="grid grid-cols-3 gap-4">
    {customers.map((customer) => (
      <CustomerCard key={customer.id} customer={customer} onSelect={onSelect} />
    ))}
  </div>
);