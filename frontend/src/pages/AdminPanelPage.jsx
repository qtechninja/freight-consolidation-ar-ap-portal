import { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { Users, FileText, DollarSign, AlertTriangle, CheckCircle } from 'lucide-react';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Table from '../components/ui/Table';
import Modal from '../components/ui/Modal';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import ErrorState from '../components/ui/ErrorState';

export default function AdminPanelPage() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [users, setUsers] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [discrepancies, setDiscrepancies] = useState([]);
  const [responseModal, setResponseModal] = useState(null);
  const [adminResponse, setAdminResponse] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user?.role !== 'admin') return <Navigate to="/" replace />;

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [usersData, invoicesData, discData] = await Promise.all([
        api.get('/admin/users').catch(() => []),
        api.get('/invoices').catch(() => []),
        api.get('/discrepancies').catch(() => []),
      ]);
      setUsers(Array.isArray(usersData) ? usersData : []);
      setInvoices(Array.isArray(invoicesData) ? invoicesData : []);
      setDiscrepancies(Array.isArray(discData) ? discData : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleStatusChange = async (invoiceId, newStatus) => {
    try {
      await api.patch(`/admin/invoices/${invoiceId}`, { status: newStatus });
      addToast(`Invoice status updated to ${newStatus}`, 'success');
      fetchData();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleResolveDiscrepancy = async () => {
    if (!responseModal) return;
    setSubmitting(true);
    try {
      await api.patch(`/discrepancies/${responseModal.id}`, {
        status: 'resolved',
        adminResponse,
      });
      addToast('Discrepancy resolved', 'success');
      setResponseModal(null);
      setAdminResponse('');
      fetchData();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorState message={error} onRetry={fetchData} />;

  const totalRevenue = invoices
    .filter((inv) => inv.status === 'paid')
    .reduce((s, inv) => s + parseFloat(inv.totalAmount || inv.amount || 0), 0);

  const openDiscrepancies = discrepancies.filter((d) => d.status !== 'resolved');

  const statCards = [
    { label: 'Users', value: users.length, icon: Users, color: 'bg-blue-500' },
    { label: 'Invoices', value: invoices.length, icon: FileText, color: 'bg-purple-500' },
    {
      label: 'Revenue (Paid)',
      value: `$${totalRevenue.toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
      icon: DollarSign,
      color: 'bg-emerald-500',
    },
    {
      label: 'Open Discrepancies',
      value: openDiscrepancies.length,
      icon: AlertTriangle,
      color: 'bg-amber-500',
    },
  ];

  const userColumns = [
    { key: 'name', label: 'Name', render: (v) => v || '-' },
    { key: 'email', label: 'Email' },
    {
      key: 'role',
      label: 'Role',
      render: (v) => (
        <Badge variant={v === 'admin' ? 'primary' : 'success'}>{v || 'user'}</Badge>
      ),
    },
    {
      key: 'createdAt',
      label: 'Joined',
      render: (v) => (v ? new Date(v).toLocaleDateString() : '-'),
    },
  ];

  const statusVariant = (status) => {
    switch (status?.toLowerCase()) {
      case 'paid': return 'success';
      case 'overdue': return 'danger';
      case 'pending': return 'warning';
      default: return 'primary';
    }
  };

  const invoiceColumns = [
    {
      key: 'invoiceNumber',
      label: 'Invoice #',
      render: (v) => <span className="font-mono text-sm">{v || '-'}</span>,
    },
    {
      key: 'totalAmount',
      label: 'Amount',
      render: (v, row) =>
        `$${parseFloat(v || row.amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
    },
    {
      key: 'status',
      label: 'Status',
      render: (v, row) => (
        <div className="flex items-center gap-2">
          <Badge variant={statusVariant(v)}>{v || 'N/A'}</Badge>
          {v !== 'paid' && (
            <select
              className="text-xs border border-gray-300 rounded px-1 py-0.5"
              value=""
              onChange={(e) => {
                if (e.target.value) handleStatusChange(row.id, e.target.value);
              }}
            >
              <option value="">Change...</option>
              <option value="pending">Pending</option>
              <option value="paid">Paid</option>
              <option value="overdue">Overdue</option>
            </select>
          )}
        </div>
      ),
    },
    {
      key: 'dueDate',
      label: 'Due Date',
      render: (v) => (v ? new Date(v).toLocaleDateString() : '-'),
    },
  ];

  const discrepancyColumns = [
    {
      key: 'invoiceNumber',
      label: 'Invoice',
      render: (v, row) => (
        <span className="font-mono text-sm">{v || row.invoiceId || '-'}</span>
      ),
    },
    { key: 'description', label: 'Issue', render: (v) => <span className="text-sm">{v}</span> },
    {
      key: 'status',
      label: 'Status',
      render: (v) => (
        <Badge variant={v === 'resolved' ? 'success' : 'warning'}>{v || 'open'}</Badge>
      ),
    },
    {
      key: 'createdAt',
      label: 'Reported',
      render: (v) => (v ? new Date(v).toLocaleDateString() : '-'),
    },
    {
      key: 'actions',
      label: '',
      render: (_, row) =>
        row.status !== 'resolved' ? (
          <Button
            variant="secondary"
            onClick={(e) => {
              e.stopPropagation();
              setResponseModal(row);
              setAdminResponse('');
            }}
            className="text-xs"
          >
            <CheckCircle size={14} className="mr-1 inline" />
            Resolve
          </Button>
        ) : null,
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Admin Panel</h1>
        <p className="text-sm text-gray-500 mt-1">System administration and management</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((s) => (
          <Card key={s.label}>
            <div className="card-body flex items-center gap-4">
              <div className={`${s.color} w-12 h-12 rounded-lg flex items-center justify-center flex-shrink-0`}>
                <s.icon size={24} className="text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-500">{s.label}</p>
                <p className="text-2xl font-bold text-gray-900">{s.value}</p>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">User Management</h2>
        {users.length > 0 ? (
          <Table columns={userColumns} data={users} />
        ) : (
          <Card>
            <div className="card-body text-center text-sm text-gray-500 py-6">No users found.</div>
          </Card>
        )}
      </div>

      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Invoice Management</h2>
        {invoices.length > 0 ? (
          <Table columns={invoiceColumns} data={invoices} />
        ) : (
          <Card>
            <div className="card-body text-center text-sm text-gray-500 py-6">No invoices found.</div>
          </Card>
        )}
      </div>

      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Discrepancies ({openDiscrepancies.length} open)
        </h2>
        {discrepancies.length > 0 ? (
          <Table columns={discrepancyColumns} data={discrepancies} />
        ) : (
          <Card>
            <div className="card-body text-center text-sm text-gray-500 py-6">
              No discrepancies reported.
            </div>
          </Card>
        )}
      </div>

      <Modal
        isOpen={!!responseModal}
        onClose={() => setResponseModal(null)}
        title="Resolve Discrepancy"
      >
        <div className="space-y-4">
          <div className="p-3 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-600">
              <span className="font-medium">Issue:</span> {responseModal?.description}
            </p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Admin Response
            </label>
            <textarea
              className="input-field min-h-[100px]"
              value={adminResponse}
              onChange={(e) => setAdminResponse(e.target.value)}
              placeholder="Provide your response to this discrepancy..."
            />
          </div>
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setResponseModal(null)}>
              Cancel
            </Button>
            <Button loading={submitting} onClick={handleResolveDiscrepancy}>
              Resolve
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
