import { createHashRouter } from 'react-router-dom';
import Layout from '../layouts/Layout';
import Dashboard from '../Pages/Dashboard';
import Customers from '../Pages/Customers';
import CustomerLedger from '../Pages/CustomerLedger';
import AddCustomer from '../Pages/AddCustomer';
import Sales from '../Pages/Sales';
import AddSale from '../Pages/AddSale';
import Payments from '../Pages/Payments/Payments';
import Expenses from '../Pages/Expenses';
import AddExpense from '../Pages/AddExpense';
import Products from '../Pages/Products';
import AddProduct from '../Pages/AddProduct';
import EditProduct from '../Pages/EditProduct';
import Reports from '../Pages/Reports';
import InvoiceView from '../Components/InvoiceView';
import SaleDetails from '../Pages/SaleDetails';
import TransactionHistory from '../Pages/TransactionHistory';
import Backup from '../Pages/Backup/Backup';
import Maintenance from '../Pages/Maintenance'
import EditExpense from '../Pages/EditExpense';
import EditCustomer from '../Pages/EditCustomer';
const router = createHashRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <Dashboard /> },
      { path: 'customers', element: <Customers /> },
      { path: 'customers/:customerId', element: <CustomerLedger /> },
       { path: 'customers/new', element: <AddCustomer /> },
       { path: 'customers/:id/edit', element: <EditCustomer /> },
      { path: 'sales', element: <Sales /> },
      { path: 'sales/new', element: <AddSale /> },
      { path: 'invoice/:invoiceNumber', element: <InvoiceView /> },
      { path: 'sales/:saleId', element: <SaleDetails /> },
      { path: 'payments', element: <Payments /> },
      { path: 'payments/history/:customerId', element: <TransactionHistory /> },
      { path: 'expenses', element: <Expenses /> },
       { path: 'expenses/new', element: <AddExpense /> },
      { path: 'expenses/:id/edit', element: <EditExpense /> },
      { path: 'products', element: <Products /> },
       { path: 'products/new', element: <AddProduct /> },
      { path: 'products/:id/edit', element: <EditProduct /> },
      { path: 'reports', element: <Reports /> },
      { path: 'backup', element: <Backup /> },
      { path: 'settings', element: <Maintenance /> },
    ],
  },
]);

export default router;