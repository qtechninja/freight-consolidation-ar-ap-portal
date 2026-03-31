import { Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import UploadOrdersPage from './pages/UploadOrdersPage';
import ConsolidationReviewPage from './pages/ConsolidationReviewPage';
import InvoicesPage from './pages/InvoicesPage';
import InvoiceDetailPage from './pages/InvoiceDetailPage';
import PaymentHistoryPage from './pages/PaymentHistoryPage';
import AdminPanelPage from './pages/AdminPanelPage';

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<Layout />}>
            <Route index element={<DashboardPage />} />
            <Route path="upload" element={<UploadOrdersPage />} />
            <Route path="consolidation" element={<ConsolidationReviewPage />} />
            <Route path="consolidation/:id" element={<ConsolidationReviewPage />} />
            <Route path="invoices" element={<InvoicesPage />} />
            <Route path="invoices/:id" element={<InvoiceDetailPage />} />
            <Route path="payments" element={<PaymentHistoryPage />} />
            <Route path="admin" element={<AdminPanelPage />} />
          </Route>
        </Routes>
      </ToastProvider>
    </AuthProvider>
  );
}
