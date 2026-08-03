/**
 * SearchRecent Component
 * Shows recent customers, sales, and invoices when search query is empty.
 */

import React, { memo } from 'react';
import { Clock, User, Receipt, ShoppingCart, ArrowRight } from 'lucide-react';
import SearchItem from './SearchItem';
import SearchSection from './SearchSection';

const sectionConfig = {
  customers: { title: 'Recent Customers', icon: User, route: '/customers' },
  sales: { title: 'Recent Sales', icon: ShoppingCart, route: '/sales' },
  invoices: { title: 'Recent Invoices', icon: Receipt, route: '/sales' },
};

const SearchRecent = memo(function SearchRecent({ recent, onNavigate }) {
  const hasAny = Object.values(recent).some((arr) => arr?.length > 0);

  if (!hasAny) {
    return (
      <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
        <div className="w-14 h-14 rounded-2xl bg-surface-container-high flex items-center justify-center mb-3">
          <Clock className="w-7 h-7 text-on-surface-variant/40" />
        </div>
        <p className="text-sm font-medium text-on-surface mb-1">
          Start typing to search
        </p>
        <p className="text-xs text-on-surface-variant/60">
          Search across customers, invoices, sales, payments, and products.
        </p>
      </div>
    );
  }

  const formatAmount = (val) => {
    if (val == null) return '';
    return `PKR ${Number(val).toLocaleString('en-PK')}`;
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleDateString('en-PK', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  return (
    <div className="py-2">
      {Object.entries(recent).map(([key, items]) => {
        if (!items?.length) return null;
        const config = sectionConfig[key];
        return (
          <SearchSection key={key} title={config.title} count={items.length}>
            {items.map((item) => {
              let title, subtitle, meta, route;

              if (key === 'customers') {
                title = item.name;
                subtitle = item.phone || item.address;
                meta = item.outstanding_balance
                  ? `Outstanding ${formatAmount(item.outstanding_balance)}`
                  : '';
                route = `/customers/${item.id}`;
              } else if (key === 'sales') {
                title = `Sale #${item.id}`;
                subtitle = item.customer_name;
                meta = formatAmount(item.total_amount);
                route = `/sales/${item.id}`;
              } else if (key === 'invoices') {
                title = item.invoice_number || `Invoice #${item.id}`;
                subtitle = item.customer_name;
                meta = formatAmount(item.total_amount);
                route = `/sales/${item.id}`;
              }

              return (
                <SearchItem
                  key={`${key}-${item.id}`}
                  icon={config.icon}
                  title={title}
                  subtitle={subtitle}
                  meta={meta}
                  badge={item.payment_status}
                  isSelected={false}
                  query=""
                  onClick={() => onNavigate(route)}
                  onMouseEnter={() => {}}
                  itemRef={() => {}}
                />
              );
            })}
          </SearchSection>
        );
      })}
    </div>
  );
});

export default SearchRecent;