import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { useToast } from '../contexts/ToastContext';
import { Package, Layers, FileText, DollarSign, Upload, PlayCircle, Eye } from 'lucide-react';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Table from '../components/ui/Table';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import ErrorState from '../components/ui/ErrorState';

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();
  const { addToast } = useToast();

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [dashData, invoiceData] = await Promise.all([
        api.get('/admin/dashboard').catch(() => null),
        api.get('/invoices').catch(() => []),
      ]);

      if (dashData && dashData.stats) {
        setStats({
          totalOrders: dashData.stats.totalOrders || 0,
          activeConsolidations: dashData.stats.pendingConsolidations || 0,
          openInvoices: dashData.stats.totalInvoices - (dashData.stats.totalRevenue > 0 ? 1 : 0),
          outstandingAmount: dashData.stats.outstandingAmount || 0,
        });
        setInvoices(dashData.recentInvoices || []);
      } else {
        const invList = Array.isArray(invoiceData) ? invoiceData : [];
        const outstanding = invList
          .filter((inv) => inv.status !== 'paid')
          .reduce((sum, inv) => sum + parseFloat(inv.amount || 0), 0);
        setStats({
          totalOrders: 0,
          activeConsolidations: 0,
          openInvoices: invList.filter((inv) => inv.status !== 'paid').length,
          outstandingAmount: outstanding,
        });
        setInvoices(invList.slice(0, 5));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorState message={error} onRetry={fetchData} />;

  const statCards = [
    {
      label: 'Total Orders',
      value: stats?.totalOrders || 0,
      icon: Package,
      color: 'bg-blue-500',
    },
    {
      label: 'Active Consolidations',
      value: stats?.activeConsolidations || 0,
      icon: Layers,
      color: 'bg-purple-500',
    },
    {
      label: 'Open Invoices',
      value: stats?.openInvoices || 0,
      icon: FileText,
      color: 'bg-amber-500',
    },
    {
      label: 'Outstanding Amount',
      value: `$${(stats?.outstandingAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
      icon: DollarSign,
      color: 'bg-emerald-500',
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
    { key: 'invoiceNumber', label: 'Invoice #', render: (v) => v || '-' },
    {
      key: 'totalAmount',
      label: 'Amount',
      render: (v, row) => `$${parseFloat(row.amount || v || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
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
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-sm text-gray-500 mt-1">Overview of your freight operations</p>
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

      <div className="flex flex-wrap gap-3">
        <Button onClick={() => navigate('/upload')}>
          <Upload size={16} className="mr-2 inline" />
          Upload Orders
        </Button>
        <Button
          variant="secondary"
          onClick={async () => {
            try {
              const res = await api.post('/consolidation/run', { uploadBatchId: 1 });
              const first = Array.isArray(res) ? res[0] : res;
              addToast(`Consolidation created with ${first?.consolidation?.truckCount || first?.trucks?.length || 0} trucks`, 'success');
              navigate(`/consolidation/${first?.consolidation?.id || ''}`);
            } catch (err) {
              addToast(err.message, 'error');
            }
          }}
        >
          <PlayCircle size={16} className="mr-2 inline" />
          Run Consolidation
        </Button>
        <Button variant="secondary" onClick={() => navigate('/invoices')}>
          <Eye size={16} className="mr-2 inline" />
          View Invoices
        </Button>
      </div>

      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Recent Invoices</h2>
        {invoices.length > 0 ? (
          <Table
            columns={invoiceColumns}
            data={invoices}
            onRowClick={(row) => navigate(`/invoices/${row.id}`)}
          />
        ) : (
          <Card>
            <div className="card-body text-center text-sm text-gray-500 py-8">
              No invoices yet. Upload orders and run consolidation to generate invoices.
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
