import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api';
import { useToast } from '../contexts/ToastContext';
import { Truck, Package, ChevronDown, ChevronUp, CheckCircle } from 'lucide-react';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Table from '../components/ui/Table';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import ErrorState from '../components/ui/ErrorState';
import EmptyState from '../components/ui/EmptyState';

function UtilizationBar({ percent }) {
  const color =
    percent >= 80 ? 'bg-emerald-500' : percent >= 60 ? 'bg-amber-500' : 'bg-red-500';
  return (
    <div className="w-full bg-gray-200 rounded-full h-3">
      <div
        className={`${color} h-3 rounded-full transition-all duration-500`}
        style={{ width: `${Math.min(percent, 100)}%` }}
      />
    </div>
  );
}

function TruckCard({ truck, index }) {
  const [expanded, setExpanded] = useState(false);
  const utilization = truck.utilization || (truck.totalWeight / 44000) * 100;
  let orders = truck.orders || [];
  if (typeof orders === 'string') {
    try { orders = JSON.parse(orders); } catch { orders = []; }
  }
  if (orders.length > 0 && typeof orders[0] === 'string') {
    orders = orders.map((o) => ({ orderNumber: o }));
  }

  const orderColumns = [
    { key: 'orderNumber', label: 'Order #' },
    { key: 'receiverName', label: 'Receiver', render: (v, row) => v || row.destination || '-' },
    { key: 'weight', label: 'Weight', render: (v) => (v ? `${v.toLocaleString()} lbs` : '-') },
    { key: 'pallets', label: 'Pallets' },
  ];

  return (
    <Card className="overflow-hidden">
      <div
        className="card-body cursor-pointer"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
              <Truck size={20} className="text-blue-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">
                Truck {index + 1}
                {truck.route && (
                  <span className="text-sm font-normal text-gray-500 ml-2">
                    {truck.route}
                  </span>
                )}
              </h3>
              <p className="text-sm text-gray-500">
                {orders.length} orders | {(truck.totalWeight || 0).toLocaleString()} lbs | {truck.totalPallets || 0} pallets
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-medium text-gray-700">
                {utilization.toFixed(1)}% utilized
              </p>
              <div className="w-32 mt-1">
                <UtilizationBar percent={utilization} />
              </div>
            </div>
            {expanded ? (
              <ChevronUp size={20} className="text-gray-400" />
            ) : (
              <ChevronDown size={20} className="text-gray-400" />
            )}
          </div>
        </div>
        <div className="sm:hidden mt-3">
          <p className="text-sm text-gray-500 mb-1">{utilization.toFixed(1)}% utilized</p>
          <UtilizationBar percent={utilization} />
        </div>
      </div>
      {expanded && orders.length > 0 && (
        <div className="border-t border-gray-200 p-4">
          <Table columns={orderColumns} data={orders} />
        </div>
      )}
    </Card>
  );
}

export default function ConsolidationReviewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [consolidation, setConsolidation] = useState(null);
  const [consolidations, setConsolidations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [approving, setApproving] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      if (id) {
        const data = await api.get(`/consolidation/${id}`);
        const cons = data.consolidation || data;
        if (data.trucks) cons.trucks = data.trucks;
        setConsolidation(cons);
      } else {
        const data = await api.get('/consolidation');
        setConsolidations(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [id]);

  const handleApprove = async (consId) => {
    setApproving(true);
    try {
      await api.post(`/consolidation/${consId}/approve`);
      addToast('Consolidation approved successfully', 'success');
      fetchData();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setApproving(false);
    }
  };

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorState message={error} onRetry={fetchData} />;

  if (id && consolidation) {
    const trucks = consolidation.trucks || [];
    const totalWeight = trucks.reduce((s, t) => s + (t.totalWeight || 0), 0);
    const consolidationUtil = consolidation.utilization
      ? (consolidation.utilization <= 1 ? consolidation.utilization * 100 : consolidation.utilization)
      : null;
    const avgUtilization = consolidationUtil ||
      (trucks.length > 0
        ? trucks.reduce((s, t) => s + ((t.totalWeight || 0) / 44000) * 100, 0) / trucks.length
        : 0);

    const statusVariant =
      consolidation.status === 'approved'
        ? 'success'
        : consolidation.status === 'pending'
        ? 'warning'
        : 'primary';

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Consolidation Review</h1>
            <p className="text-sm text-gray-500 mt-1">
              {trucks.length} trucks | {totalWeight.toLocaleString()} lbs total | Avg utilization {avgUtilization.toFixed(1)}%
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant={statusVariant}>
              {consolidation.status?.charAt(0).toUpperCase() + consolidation.status?.slice(1)}
            </Badge>
            {consolidation.status === 'pending' && (
              <Button loading={approving} onClick={() => handleApprove(consolidation.id)}>
                <CheckCircle size={16} className="mr-2 inline" />
                Approve
              </Button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card>
            <div className="card-body text-center">
              <p className="text-sm text-gray-500">Trucks</p>
              <p className="text-3xl font-bold text-gray-900">{trucks.length}</p>
            </div>
          </Card>
          <Card>
            <div className="card-body text-center">
              <p className="text-sm text-gray-500">Total Weight</p>
              <p className="text-3xl font-bold text-gray-900">{totalWeight.toLocaleString()} lbs</p>
            </div>
          </Card>
          <Card>
            <div className="card-body text-center">
              <p className="text-sm text-gray-500">Avg Utilization</p>
              <p className={`text-3xl font-bold ${avgUtilization >= 80 ? 'text-emerald-600' : avgUtilization >= 60 ? 'text-amber-600' : 'text-red-600'}`}>
                {avgUtilization.toFixed(1)}%
              </p>
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          {trucks.map((truck, i) => (
            <TruckCard key={truck.id || i} truck={truck} index={i} />
          ))}
        </div>
      </div>
    );
  }

  if (consolidations.length === 0) {
    return (
      <EmptyState
        icon={Truck}
        title="No Consolidations Yet"
        message="Upload orders and run consolidation to see results here."
        actionLabel="Upload Orders"
        onAction={() => navigate('/upload')}
      />
    );
  }

  const listColumns = [
    {
      key: 'id',
      label: 'ID',
      render: (v) => <span className="font-mono text-xs">{String(v).slice(0, 8)}</span>,
    },
    { key: 'truckCount', label: 'Trucks', render: (v, row) => v || (row.trucks?.length ?? '-') },
    {
      key: 'totalWeight',
      label: 'Total Weight',
      render: (v) => (v ? `${v.toLocaleString()} lbs` : '-'),
    },
    {
      key: 'utilization',
      label: 'Utilization',
      render: (v) => {
        const pct = v ? (v <= 1 ? v * 100 : v) : 0;
        return (
          <div className="flex items-center gap-2">
            <div className="w-20">
              <UtilizationBar percent={pct} />
            </div>
            <span className="text-xs">{pct.toFixed(1)}%</span>
          </div>
        );
      },
    },
    {
      key: 'status',
      label: 'Status',
      render: (v) => {
        const variant = v === 'approved' ? 'success' : v === 'pending' ? 'warning' : 'primary';
        return <Badge variant={variant}>{v || 'N/A'}</Badge>;
      },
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
        <h1 className="text-2xl font-bold text-gray-900">Consolidations</h1>
        <p className="text-sm text-gray-500 mt-1">Review and approve freight consolidation plans</p>
      </div>
      <Table
        columns={listColumns}
        data={consolidations}
        onRowClick={(row) => navigate(`/consolidation/${row.id}`)}
      />
    </div>
  );
}
