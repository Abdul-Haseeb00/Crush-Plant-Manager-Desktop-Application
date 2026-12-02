# CrushPlant Pro

An offline-first desktop point-of-sale and accounting app for a crush plant (stone aggregate / construction material business). It handles customers, multi-product sales with invoices, payments with automatic allocation, expenses, reports, and database backup, all stored locally in SQLite.

- **Package name:** `crush-plant-manager` (v1.0.0)
- **App ID:** `com.crushplant.pro`
- **Currency:** PKR

## Tech Stack

| Layer | Technology |
|---|---|
| Desktop shell | Electron 42 (ES modules, `contextIsolation: true`) |
| UI | React 19, React Router 7 (hash router), Tailwind CSS 4, lucide-react icons |
| Charts | Recharts |
| Database | SQLite via `better-sqlite3` (WAL mode, foreign keys ON) |
| Exports | `exceljs` (Excel reports), `jspdf` + `jspdf-autotable` (PDF ledgers) |
| Build | Vite 8, electron-builder (NSIS / DMG / AppImage) |
| Lint | oxlint |

## Features

- **Customers**: create, edit, delete (blocked if the customer has sales or payments), unique phone number, site name and address.
- **Sales / invoices**: multi-product sales, each line with a quantity, price and optional trolley rent. Invoice numbers are sequential per year (`INV-YYYY-000001`). An amount paid at sale is supported, and invoice status (`UNPAID`, `PARTIALLY_PAID`, `PAID`) is derived automatically.
- **Payments**: payment methods are cash, bank transfer and cheque. A payment can target one invoice, or be auto-allocated FIFO across the customer's oldest unpaid invoices. Payments cannot exceed the outstanding balance, and the payment date cannot precede the invoice's business date.
- **Customer ledger / transaction history**: invoice-grouped chronological ledger with debit/credit entries, frozen per-row balances and a running account balance. Can be exported to PDF.
- **Products**: categories are aggregate, base and powder. Each has a price per trolley and a price per dumper, with a price-change audit trail (`price_history`). Six default products are seeded (Crush 20mm, Crush 10mm, Khaka, GSB, Sub-base, Stone Dust).
- **Expenses**: categories are fuel, maintenance, labor, utility, rent and other.
- **Reports**: dashboard summary, sales, payments, expenses and outstanding-balance reports. Periods are daily, weekly, monthly, yearly, custom month or custom range, with comparison against the previous period. Exports to Excel.
- **Universal search**: debounced global search modal across customers, sales, payments, invoices and products, plus recent items.
- **Receipt printing**: 80mm thermal receipts. In development a print dialog is shown. In production it prints silently. A receipt-to-PDF test path is also available.
- **Backup & restore**: one-click `.db` backup (WAL checkpoint, then file copy). Restore validates the SQLite header, replaces the database and relaunches the app.
- **Demo data**: a seeding routine generates random customers, sales, payments and expenses.

## Project Structure

```
├── electron/                     # Main process (Node.js)
│   ├── main.mjs                  # App entry: window, DB init, IPC, PDF/print handlers
│   ├── preload.js                # Exposes `window.api` to the renderer via contextBridge
│   ├── config/print.config.js    # Printer settings (80mm, silent in production)
│   ├── database/
│   │   ├── databaseConnection.js # better-sqlite3 connection (userData/crushplant-data.db)
│   │   ├── initializeDatabase.js # Create tables → migrations → indexes → seed → sync sequence
│   │   ├── schema/               # One file per table
│   │   ├── migrations/           # Idempotent migrations for older database versions
│   │   ├── indexes/              # Index definitions
│   │   ├── seeds/ + seedDatabase.js
│   │   └── constants.js          # Valid statuses, payment methods, categories, default products
│   ├── ipc/                      # ipcMain handlers per domain (registered in registerHandlers.js)
│   ├── services/                 # Business rules and validation
│   ├── repositories/             # SQL access
│   └── utils/                    # Invoice numbers, Excel exporter, formatters
├── src/                          # Renderer (React)
│   ├── router/Router.jsx         # Hash router with all routes
│   ├── layouts/Layout.jsx        # Sidebar + header + global search modal
│   ├── Pages/                    # Dashboard, Customers, Sales, Payments, Expenses,
│   │                             #   Products, Reports, Backup, Search, ...
│   ├── Components/               # Sidebar, Header, InvoiceView, dialogs, ledger table
│   ├── hooks/                    # usePaymentData, useSearch, useKeyboardNavigation, useDialog
│   └── utils/                    # historyBuilder (ledger engine), ledgerStatus, pdfExporter
├── public/ · dist/               # Static assets · Vite build output
└── vite.config.js                # base './' for file:// loading, '@' alias → src
```

### Architecture

The app uses a layered design with a strict process boundary:

```
React page → window.api.* (preload) → ipcMain handler → service → repository → SQLite
```

- **Handlers** only receive and return data.
- **Services** hold validation and business rules, such as FIFO allocation and status recalculation.
- **Repositories** run the SQL.
- The renderer never touches Node or the database directly.

## Data Model

| Table | Purpose |
|---|---|
| `customers` | Name, phone, site name, address |
| `products` | Name, category, `price_per_trolley`, `price_per_dumper` |
| `sales` | Invoice header: `invoice_number` (unique), customer, dates, subtotal, trolley rent, total, `amount_paid_at_sale`, `invoice_status` |
| `sale_items` | Line items: quantity, unit price, trolley rent, line totals (cascade-deleted with the sale) |
| `payments` | Customer payment: amount, method, date, reference number, optional primary `sale_id` |
| `payment_allocations` | How a payment is split across invoices (`allocated_amount`) |
| `expenses` | Description, category, date, amount, method (cash, bank transfer, cheque, vendor credit) |
| `price_history` | Product price change audit trail |
| `invoice_sequence` | Last invoice number used per year |

The code relies on these rules:

- Sales and payments carry a `business_date`, which is the user-selected date used for ordering and validation.
- `total_paid` and `balance_due` are not stored on `sales`. They are calculated, and any stale columns are dropped at startup.
- Schema changes are handled by migrations that run on every startup. They check the existing columns first.

## Routes

| Path | Page |
|---|---|
| `/` | Dashboard |
| `/customers`, `/customers/new`, `/customers/:customerId`, `/customers/:id/edit` | Customer list, add, ledger, edit |
| `/sales`, `/sales/new`, `/sales/:saleId`, `/sales/edit/:id` | Sales list, add, details, edit |
| `/invoice/:invoiceNumber` | Invoice view |
| `/payments`, `/payments/history/:customerId` | Payments, transaction history |
| `/expenses`, `/expenses/new`, `/expenses/:id/edit` | Expenses |
| `/products`, `/products/new`, `/products/:id/edit` | Products |
| `/reports` | Reports and exports |
| `/backup` | Backup & restore |
| `/settings` | Currently a "Under Maintenance" placeholder page |

## Getting Started

**Prerequisites:** Node.js and a build toolchain able to compile native modules (`better-sqlite3`).

```bash
npm install            # postinstall rebuilds better-sqlite3 for Electron
npm run electron:dev   # Vite dev server on :5173 + Electron
```

| Script | Description |
|---|---|
| `npm run dev` | Vite dev server only (the app needs Electron for `window.api`) |
| `npm run build` | Build the renderer to `dist/` |
| `npm run electron:preview` | Build, then run Electron against `dist/` |
| `npm run electron:build` | Package installers to `release/` (NSIS / DMG / AppImage) |

The database lives in Electron's `userData` folder as `crushplant-data.db`. The path is also available in-app via the Backup page.

To load demo data, uncomment `seedDemoData()` in `electron/main.mjs`. The `seed:run` IPC channel exists, but nothing in `preload.js` exposes it to the UI.

