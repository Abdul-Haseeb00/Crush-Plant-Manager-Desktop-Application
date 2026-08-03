/**
 * SearchResults Component
 * Renders grouped search results with keyboard navigation support.
 * Maps raw DB results into SearchItem props per category.
 * 
 * FIXED: Column names now match the actual schema (id, invoice_status, etc.)
 */

import React, { memo, useMemo } from 'react';
import {
  User,
  Receipt,
  ShoppingCart,
  Banknote,
  Package,
} from 'lucide-react';
import SearchSection from './SearchSection';
import SearchItem from './SearchItem';
import SearchEmpty from './SearchEmpty';
import SearchLoading from './SearchLoading';

const categoryConfig = {
  customers: { title: 'Customers', icon: User, routePrefix: '/customers' },
  invoices: { title: 'Invoices', icon: Receipt, routePrefix: '/sales' },
  sales: { title: 'Sales', icon: ShoppingCart, routePrefix: '/sales' },
  payments: { title: 'Payments', icon: Banknote, routePrefix: '/payments' },
  products: { title: 'Products', icon: Package, routePrefix: '/products' },
};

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

const SearchResults = memo(function SearchResults({
  results,
  query,
  isLoading,
  isEmpty,
  selectedIndex,
  setSelectedIndex,
  setItemRef,
  onNavigate,
}) {
  // Flatten all results into a single array with category info for keyboard nav
  const flatItems = useMemo(() => {
    const items = [];
    Object.entries(results).forEach(([category, arr]) => {
      arr.forEach((item) => {
        items.push({ category, item });
      });
    });
    return items;
  }, [results]);

  // Track running index across sections
  let globalIndex = -1;

  const getItemProps = (category, item) => {
    const config = categoryConfig[category];
    let title, subtitle, meta, badge, route;

    switch (category) {
      case 'customers':
        title = item.name;
        subtitle = item.phone || item.address || 'No contact info';
        meta = item.outstanding_balance
          ? `Outstanding ${formatAmount(item.outstanding_balance)}`
          : '';
        route = `${config.routePrefix}/${item.id}`;
        break;

      case 'invoices':
        title = item.invoice_number || `Invoice #${item.id}`;
        subtitle = item.customer_name || 'Unknown customer';
        meta = formatAmount(item.total_amount);
        badge = item.payment_status; // mapped from invoice_status in repo
        route = `${config.routePrefix}/${item.id}`;
        break;

      case 'sales':
        title = item.invoice_number
          ? `Sale ${item.invoice_number}`
          : `Sale #${item.id}`;
        subtitle = item.customer_name || formatDate(item.sale_date);
        meta = formatAmount(item.total_amount);
        badge = item.payment_status; // mapped from invoice_status in repo
        route = `${config.routePrefix}/${item.id}`;
        break;

      case 'payments':
        title = `Payment #${item.id}`;
        subtitle = `${item.payment_method} — ${item.customer_name || 'Unknown'}`;
        meta = formatAmount(item.amount);
        route = `${config.routePrefix}/${item.id}`;
        break;

      case 'products':
        title = item.name;
        subtitle = item.category;
        meta = item.current_price ? formatAmount(item.current_price) : '';
        route = `${config.routePrefix}/${item.id}`;
        break;

      default:
        title = String(item.id);
        route = '/';
    }

    return { title, subtitle, meta, badge, route, icon: config.icon };
  };

  if (isLoading) {
    return <SearchLoading />;
  }

  if (isEmpty) {
    return <SearchEmpty query={query} />;
  }

  const hasAnyResults = Object.values(results).some((arr) => arr.length > 0);
  if (!hasAnyResults && query.trim()) {
    return <SearchEmpty query={query} />;
  }

  return (
    <div
      id="search-results-list"
      role="listbox"
      aria-label="Search results"
      className="max-h-[60vh] overflow-y-auto"
    >
      {Object.entries(results).map(([category, items]) => {
        if (!items.length) return null;
        const config = categoryConfig[category];

        return (
          <SearchSection key={category} title={config.title} count={items.length}>
            {items.map((item) => {
              globalIndex += 1;
              const idx = globalIndex;
              const props = getItemProps(category, item);

              return (
                <SearchItem
                  key={`${category}-${item.id}`}
                  icon={props.icon}
                  title={props.title}
                  subtitle={props.subtitle}
                  meta={props.meta}
                  badge={props.badge}
                  isSelected={selectedIndex === idx}
                  query={query}
                  onClick={() => onNavigate(props.route)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  itemRef={(el) => setItemRef(el, idx)}
                />
              );
            })}
          </SearchSection>
        );
      })}
    </div>
  );
});

export default SearchResults;