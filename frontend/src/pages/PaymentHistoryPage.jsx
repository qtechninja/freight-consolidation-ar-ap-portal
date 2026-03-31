import { useState, useEffect } from 'react';
import api from '../api';
import { DollarSign, Clock, AlertCircle, CheckCircle } from 'lucide-react';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Table from '../components/ui/Table';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import ErrorState from '../components/ui/ErrorState';
import EmptyState from '../components/ui/EmptyState';

export default function PaymentHistoryPage() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchData = async () => {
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
    fetchData();
  }, []);

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorState message={error} onRetry={fetchData} />;

  const paid = invoices.filter((inv) => inv.status === 'paid');
  const outstanding = invoices.filter((inv) => inv.status === 'pending');
  const overdue = invoices.filter((inv) => inv.status === 'overdue');

  const totalPaid = paid.reduce((s, inv) => s + parseFloat(inv.totalAmount || inv.amount || 0), 0);
  const totalOutstanding = outstanding.reduce((s, inv) => s + parseFloat(inv.totalAmount || inv.amount || 0), 0);
  const totalOverdue = overdue.reduce((s, inv) => s + parseFloat(inv.totalAmount || inv.amount || 0), 0);

  const summaryCards = [
    {
      label: 'Total Paid',
      value: `$${totalPaid.toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
      icon: CheckCircle,
      color: 'bg-emerald-500',
      count: paid.length,
    },
    {
      label: 'Outstanding',
      value: `$${totalOutstanding.toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
      icon: Clock,
      color: 'bg-amber-500',
      count: outstanding.length,
    },
    {
      label: 'Overdue',
      value: `$${totalOverdue.toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
      icon: AlertCircle,
      color: 'bg-red-500',
      count: overdue.length,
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
      key: 'paidAt',
      label: 'Paid Date',
      render: (v, row) => {
        const d = v || (row.status === 'paid' ? row.updatedAt : null);
        return d ? new Date(d).toLocaleDateString() : '-';
      },
    },
  ];

  if (invoices.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Payment History</h1>
          <p className="text-sm text-gray-500 mt-1">Track payments and outstanding balances</p>
        </div>
        <EmptyState
          icon={DollarSign}
          title="No Payment History"
          message="Payment records will appear here once invoices are created and processed."
        />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Payment History</h1>
        <p className="text-sm text-gray-500 mt-1">Track payments and outstanding balances</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {summaryCards.map((s) => (
          <Card key={s.label}>
            <div className="card-body flex items-center gap-4">
              <div className={`${s.color} w-12 h-12 rounded-lg flex items-center justify-center flex-shrink-0`}>
                <s.icon size={24} className="text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-500">{s.label}</p>
                <p className="text-2xl font-bold text-gray-900">{s.value}</p>
                <p className="text-xs text-gray-400">{s.count} invoice(s)</p>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {paid.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Paid Invoices</h2>
          <Table columns={columns} data={paid} />
        </div>
      )}

      {outstanding.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Outstanding</h2>
          <Table columns={columns} data={outstanding} />
        </div>
      )}

      {overdue.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Overdue</h2>
          <Table columns={columns} data={overdue} />
        </div>
      )}
    </div>
  );
}
