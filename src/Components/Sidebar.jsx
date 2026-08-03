// src/components/SideNavBar.jsx
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Receipt,
  Banknote,
  Wallet,
  Package,
  BarChart3,
  RefreshCw,
  Settings,
  Factory,
} from 'lucide-react';

const SideNavBar = () => {
  const mainNav = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/customers', label: 'Customers', icon: Users },
    { to: '/sales', label: 'Sales', icon: Receipt },
    { to: '/payments', label: 'Payments', icon: Banknote },
    { to: '/expenses', label: 'Expenses', icon: Wallet },
    { to: '/products', label: 'Products', icon: Package },
    { to: '/reports', label: 'Reports', icon: BarChart3 },
  ];

  const bottomNav = [
    { to: '/backup', label: 'Backup', icon: RefreshCw },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  const linkClasses = ({ isActive }) =>
    [
      'flex items-center gap-3 px-3 py-2.5 rounded-lg font-body-md transition-all duration-200 group relative',
      isActive
        ? 'bg-secondary-container text-on-secondary-container font-semibold before:absolute before:left-0 before:top-1/2 before:-translate-y-1/2 before:w-[3px] before:h-5 before:rounded-r-full before:bg-primary'
        : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface',
    ].join(' ');

  return (
    <div className="flex flex-col h-full select-none bg-surface">
      {/* Brand */}
      <div className="flex items-center gap-3 px-3 py-5 mb-2">
        <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center shrink-0">
          <Factory className="w-5 h-5 text-on-primary" />
        </div>
        <div className="min-w-0">
          <h1 className="text-base font-bold text-primary leading-none tracking-tight">
            CrushPlant
          </h1>
          <p className="text-[10px] text-on-surface-variant uppercase tracking-wider mt-0.5">
            Pro
          </p>
        </div>
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-2">
        {mainNav.map((item) => (
          <NavLink key={item.to} to={item.to} className={linkClasses} title={item.label}>
            <item.icon className="w-5 h-5 shrink-0" />
            <span className="truncate">{item.label}</span>
          </NavLink>
        ))}

        {/* Bottom Section */}
        <div className="pt-4 mt-4 border-t border-outline-variant space-y-0.5">
          {bottomNav.map((item) => (
            <NavLink key={item.to} to={item.to} className={linkClasses} title={item.label}>
              <item.icon className="w-5 h-5 shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          ))}
        </div>
      </nav>

      {/* App Version Footer */}
      <div className="px-3 py-3 mt-auto">
        <p className="text-[10px] text-on-surface-variant/60 text-center">
          v1.0.0 • SQLite
        </p>
      </div>
    </div>
  );
};

export default SideNavBar;