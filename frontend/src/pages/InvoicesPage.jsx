import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { FileText } from 'lucide-react';
import Badge from '../components/ui/Badge';
import Table from '../components/ui/Table';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import ErrorState from '../components/ui/ErrorState';
import EmptyState from '../components/ui/EmptyState';

const STATUS_TABS = ['all', 'pending', 'paid', 'overdue'];

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('all');
  const navigate = useNavigate();

  const fetchInvoices = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.get('/invoices');
      setInvoices(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvoices();
  }, []);

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorState message={error} onRetry={fetchInvoices} />;

  const filtered =
    activeTab === 'all'
      ? invoices
      : invoices.filter((inv) => inv.status?.toLowerCase() === activeTab);

  const statusVariant = (status) => {
    switch (status?.toLowerCase()) {
      case 'paid': return 'success';
      case 'overdue': return 'danger';
      case 'pending': return 'warning';
      default: return 'primary';
    }
  };

  const columns = [
    {
      key: 'invoiceNumber',
      label: 'Invoice #',
      render: (v) => <span className="font-mono font-medium text-gray-900">{v || '-'}</span>,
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
      render: (v) => <Badge variant={statusVariant(v)}>{v || 'N/A'}</Badge>,
    },
    {
      key: 'dueDate',
      label: 'Due Date',
      render: (v) => (v ? new Date(v).toLocaleDateString() : '-'),
    },
    {
      key: 'createdAt',
      label: 'Created',
      render: (v) => (v ? new Date(v).toLocaleDateString() : '-'),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Invoices</h1>
        <p className="text-sm text-gray-500 mt-1">
          Manage and track all freight invoices
        </p>
      </div>

      <div className="flex gap-1 border-b border-gray-200">
        {STATUS_TABS.map((tab) => {
          const count =
            tab === 'all'
              ? invoices.length
              : invoices.filter((inv) => inv.status?.toLowerCase() === tab).length;
          return (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tab
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
              <span className="ml-1.5 text-xs bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded-full">
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No Invoices Found"
          message={
            activeTab === 'all'
              ? 'Invoices will appear here once consolidations are approved.'
              : `No ${activeTab} invoices at this time.`
          }
        />
      ) : (
        <Table
          columns={columns}
          data={filtered}
          onRowClick={(row) => navigate(`/invoices/${row.id}`)}
        />
      )}
    </div>
  );
}
